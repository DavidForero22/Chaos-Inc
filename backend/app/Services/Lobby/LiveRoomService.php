<?php
// app/Services/Lobby/LiveRoomService.php

namespace App\Services\Lobby;

use App\Events\RoomListUpdated;
use App\Events\RoomStateUpdated;
use App\Exceptions\GameException;
use App\Exceptions\RoomException;
use App\Jobs\ProcessDisconnectionJob;
use App\Services\Auth\TokenService;
use App\Services\Game\Bots\BotSeats;
use App\Services\Game\Status\DisconnectionService;
use App\Services\Game\Status\GameFinalizationService;
use App\Services\Game\Status\ReconnectionService;
use App\Support\RoomLock;
use App\Support\RoomLogger;
use App\Support\SoloRoom;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Hash;

class LiveRoomService
{
    public function __construct(
        protected GameFinalizationService $finalizationService,
        protected TokenService $tokenService,
        protected DisconnectionService $disconnectionService,
        protected ReconnectionService $reconnectionService,
        protected BotSeats $botSeats,
        protected RoomInviteService $invites,
    ) {}

    public function joinRoom(string $roomId, string $playerId, string $playerName, ?string $password = null): array
    {
        // Sin esto, el mismo jugador podría entrar en dos salas a la vez
        return RoomLock::run("player:{$playerId}", fn() => $this->join($roomId, $playerId, $playerName, $password));
    }

    private function join(string $roomId, string $playerId, string $playerName, ?string $password): array
    {
        $currentRoom = Redis::get("player:{$playerId}:room");

        // Si el jugador ya está en otra sala distinta a la que intenta entrar
        if ($currentRoom && $currentRoom !== $roomId) {
            throw new RoomException(
                RoomException::ALREADY_IN_ANOTHER_ROOM,
                __('rooms.ya_estas_otra_partida', ['currentRoom' => $currentRoom]),
                400,
                ['otherRoomId' => $currentRoom]
            );
        }

        $roomInfoKey  = "room:{$roomId}:info";
        $roomStateKey = "room:{$roomId}:state";

        // Si la sala a la que intenta entrar ya no existe...
        if (!Redis::exists($roomInfoKey)) {
            if ($currentRoom === $roomId) {
                Redis::del("player:{$playerId}:room");
            }
            throw new RoomException(
                RoomException::ROOM_NOT_FOUND,
                __('rooms.sala_no_existe_partida'),
                404
            );
        }

        $roomInfo  = Redis::hgetall($roomInfoKey);
        $roomState = Redis::hgetall($roomStateKey);
        $room      = array_merge($roomInfo, $roomState);

        RoomLogger::info($roomId, "LiveRoomService.php::joinRoom", [
            'playerId' => $playerId,
            'roomInfo keys' => array_keys($roomInfo),
            'owner_id from roomInfo' => $roomInfo['owner_id'] ?? 'NO EXISTE',
        ]);

        $alreadyInRoom = Redis::sismember("room:{$roomId}:players", $playerId);

        // Si es un jugador nuevo entrando...
        if (!$alreadyInRoom) {
            $this->validateNewPlayerEntry($room, $roomId, $playerId, $password);

            Redis::sadd("room:{$roomId}:players", $playerId);
            Redis::setex("player:{$playerId}:room", 86400, $roomId);

            $isGuest = !is_numeric($playerId);
            $playerInfoToSave = [
                'username' => $playerName,
                'user_id'  => $isGuest ? '' : $playerId,
            ];

            $this->botSeats->yieldName($roomId, $playerName);
            Redis::hmset("room:{$roomId}:player:{$playerId}:info", $playerInfoToSave);
            $this->invites->forget($roomId, [$playerId]);

            event(new RoomListUpdated($roomId));
            event(new RoomStateUpdated($roomId));
        }

        // Si ya estaba en la sala y la partida está en curso (Reconexión)...
        else if ($room['status'] === 'in_game') {
            $playerData = Redis::hgetall("room:{$roomId}:player:{$playerId}:info");
            $this->reconnectionService->handleReconnection($roomId, $playerId, $playerData);
            Redis::setex("player:{$playerId}:room", 86400, $roomId);
        }

        $gameToken = $this->tokenService->refreshPlayerToken($roomId, $playerId);

        return [
            'message'    => $alreadyInRoom ? 'Reconnected.' : 'Joined.',
            'room_id'    => $roomId,
            'player_id'  => $playerId,
            'game_token' => $gameToken
        ];
    }

    public function leaveRoom(string $roomId, string $playerId): void
    {
        $roomInfoKey  = "room:{$roomId}:info";
        $roomStateKey = "room:{$roomId}:state";

        // Quitar la relación global antes de validar, solo si es con esta sala
        if (Redis::get("player:{$playerId}:room") === $roomId) {
            Redis::del("player:{$playerId}:room");
        }

        if (!Redis::exists($roomInfoKey)) {
            throw new RoomException(RoomException::ROOM_NOT_FOUND, __('rooms.sala_id_no_existe', ['roomId' => $roomId]), 404);
        }

        if (!Redis::sismember("room:{$roomId}:players", $playerId)) {
            throw new RoomException(RoomException::NOT_IN_ROOM, __('rooms.jugador_no_esta_esta', ['playerId' => $playerId]), 409);
        }

        // Obtener nombre para el log
        $playerName = Redis::hget("room:{$roomId}:player:{$playerId}:info", 'username') ?? "ID_{$playerId}";
        RoomLogger::info($roomId, "LiveRoomService.php::leaveRoom: El jugador {$playerName} ({$playerId}) abandonó la sala.");
        $room = array_merge(Redis::hgetall($roomInfoKey), Redis::hgetall($roomStateKey));

        if ($room['status'] === 'in_game') {
            $disconnectKey = "room:{$roomId}:disconnecting:{$playerId}";

            if (!Redis::exists($disconnectKey)) {
                Redis::setex($disconnectKey, 10, 'pending');

                ProcessDisconnectionJob::dispatch($roomId, $playerId)
                    ->delay(4);
            }
        } else {
            $this->processLobbyLeave($roomId, $playerId, $room);
        }
    }

    public function kickPlayer(string $roomId, string $adminId, string $playerToKickId): void
    {
        $roomInfoKey = "room:{$roomId}:info";

        if (!Redis::exists($roomInfoKey)) {
            throw new RoomException(RoomException::ROOM_NOT_FOUND, __('rooms.sala_no_existe'), 404);
        }

        $ownerId = (string) Redis::hget($roomInfoKey, 'owner_id');
        $adminId = (string) $adminId;

        if ($ownerId !== $adminId) {
            throw new RoomException(RoomException::NOT_LEADER, __('rooms.solo_lider_sala_puede'), 403);
        }

        if (Redis::hget("room:{$roomId}:state", 'status') !== 'waiting') {
            throw new GameException(GameException::GAME_ALREADY_STARTED, __('rooms.no_puede_expulsar_nadie'), 409);
        }

        if ($adminId === $playerToKickId) {
            throw new RoomException(RoomException::CANNOT_KICK_SELF, __('rooms.no_te_puedes_expulsar'), 422);
        }

        if (!Redis::sismember("room:{$roomId}:players", (string) $playerToKickId)) {
            throw new RoomException(RoomException::NOT_IN_ROOM, __('rooms.jugador_expulsar_no_esta'), 404);
        }

        Redis::srem("room:{$roomId}:players", $playerToKickId);
        Redis::del("player:{$playerToKickId}:room");
        $this->tokenService->deletePlayerToken($roomId, $playerToKickId);
        $this->invites->forgetFrom($roomId, $playerToKickId);

        event(new RoomListUpdated($roomId));
        event(new RoomStateUpdated(
            roomId: $roomId,
            kickedPlayerId: $playerToKickId
        ));
    }

    /** Quien lidera la sala sienta a un bot en un sitio libre */
    public function addBot(string $roomId, string $leaderId): void
    {
        $this->ensureCanSeatBots($roomId, $leaderId);

        if (Redis::scard("room:{$roomId}:players") >= (int) Redis::hget("room:{$roomId}:info", 'max_players')) {
            throw new RoomException(RoomException::ROOM_FULL, __('rooms.sala_esta_llena'), 409);
        }

        $this->botSeats->add($roomId);

        event(new RoomListUpdated($roomId));
        event(new RoomStateUpdated($roomId));
    }

    public function removeBot(string $roomId, string $leaderId, string $botId): void
    {
        $this->ensureCanSeatBots($roomId, $leaderId);

        if (!in_array($botId, $this->botSeats->in($roomId), true)) {
            throw new RoomException(RoomException::NOT_IN_ROOM, __('rooms.bot_no_esta'), 404);
        }

        $this->botSeats->remove($roomId, $botId);

        event(new RoomListUpdated($roomId));
        event(new RoomStateUpdated($roomId));
    }

    // =========================================================================
    // MÉTODOS PRIVADOS DE VALIDACIÓN Y PROCESAMIENTO
    // =========================================================================

    private function ensureCanSeatBots(string $roomId, string $leaderId): void
    {
        if (!Redis::exists("room:{$roomId}:info")) {
            throw new RoomException(RoomException::ROOM_NOT_FOUND, __('rooms.sala_no_existe'), 404);
        }

        if ((string) Redis::hget("room:{$roomId}:info", 'owner_id') !== $leaderId) {
            throw new RoomException(RoomException::NOT_LEADER, __('rooms.solo_lider_sienta_bots'), 403);
        }

        if (Redis::hget("room:{$roomId}:state", 'status') !== 'waiting') {
            throw new GameException(GameException::GAME_ALREADY_STARTED, __('rooms.bots_antes_de_empezar'), 409);
        }
    }

    private function validateNewPlayerEntry(array $room, string $roomId, string $playerId, ?string $password): void
    {
        $this->ensurePlayerNotInOtherRooms($playerId, $roomId);

        if ($room['status'] === 'in_game') {
            throw new GameException(GameException::GAME_ALREADY_STARTED, __('rooms.partida_ya_ha_empezado'), 403);
        }

        // Quien está dentro ya ha respondido por esa persona: la clave sobra
        if ($room['is_private'] === '1' && !$this->invites->isInvited($roomId, $playerId)) {
            if (!$password) throw new RoomException(RoomException::PASSWORD_REQUIRED, __('rooms.esta_sala_esta_protegida'), 403);
            if (!Hash::check($password, $room['password'])) throw new RoomException(RoomException::INCORRECT_PASSWORD, __('rooms.contrasena_incorrecta'), 403);
        }

        if (Redis::scard("room:{$roomId}:players") >= $room['max_players']) {
            $bots = $this->botSeats->in($roomId);
            if (!$bots) {
                throw new RoomException(RoomException::ROOM_FULL, __('rooms.sala_esta_llena'), 409);
            }

            // Las personas van primero: el último bot que se sentó le deja el sitio
            $this->botSeats->remove($roomId, end($bots));
        }
    }

    private function ensurePlayerNotInOtherRooms(string $playerId, string $currentRoomId): void
    {
        $activeRooms = Redis::smembers("active_rooms");
        foreach ($activeRooms as $activeRoomId) {
            if ($activeRoomId !== $currentRoomId && Redis::sismember("room:{$activeRoomId}:players", $playerId)) {
                throw new RoomException(
                    RoomException::ALREADY_IN_ANOTHER_ROOM,
                    __('rooms.ya_estas_otra_salapartida'),
                    403,
                    ['otherRoomId' => $activeRoomId]
                );
            }
        }
    }

    private function processLobbyLeave(string $roomId, string $playerId, array $room): void
    {
        Redis::srem("room:{$roomId}:players", $playerId);
        $this->tokenService->deletePlayerToken($roomId, $playerId);
        $this->invites->forgetFrom($roomId, $playerId);

        // Una sala solo con bots no espera a nadie, y tampoco pueden dirigirla
        $people = array_values(array_filter(Redis::smembers("room:{$roomId}:players"), fn($id) => !SoloRoom::isBotId($id)));

        if (!$people) {
            $this->finalizationService->destroyRoom($roomId);
        } else {
            // Reasignar dueño si se va el admin 
            if ($room['owner_id'] === $playerId) {
                $newOwnerId = $people[array_rand($people)];
                Redis::hset("room:{$roomId}:info", 'owner_id', $newOwnerId);

                $newOwnerName = Redis::hget("room:{$roomId}:player:{$newOwnerId}:info", 'username');
                if ($newOwnerName) {
                    Redis::hset("room:{$roomId}:info", 'owner_name', $newOwnerName);
                }
            }
            event(new RoomListUpdated($roomId));
            event(new RoomStateUpdated($roomId));
        }
    }
}
