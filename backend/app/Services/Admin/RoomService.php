<?php
// app/Services/Admin/RoomService.php

namespace App\Services\Admin;

use App\Events\RoomListUpdated;
use App\Events\RoomStateUpdated;
use App\Exceptions\RoomException;
use App\Http\Resources\RoomResource;
use App\Services\Game\Engine\ExperienceService;
use App\Services\Lobby\RoomInviteService;
use App\Support\CharacterLook;
use App\Support\RoomLock;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Hash;

class RoomService
{
    public function __construct(private readonly RoomInviteService $invites) {}

    public function getAllRooms(): array
    {
        $roomIds = Redis::smembers('active_rooms');

        if (empty($roomIds)) {
            return [];
        }

        // Primer pipeline: Info, Estado y lista de IDs de jugadores
        $results = Redis::pipeline(function ($pipe) use ($roomIds) {
            foreach ($roomIds as $id) {
                $pipe->hgetall("room:{$id}:info");
                $pipe->hgetall("room:{$id}:state");
                $pipe->smembers("room:{$id}:players");
            }
        });

        $roomsTemp = [];
        $index = 0;

        $playerLookups = [];

        // Procesar los resultados iniciales y preparar la búsqueda de nombres
        foreach ($roomIds as $id) {
            $infoData = $results[$index];
            $stateData = $results[$index + 1];
            $playerIds = $results[$index + 2];

            // Avanzar el índice de 3 en 3 (porque hay 3 consultas por sala)
            $index += 3;

            // Las partidas contra bots son privadas: no salen en la lista
            if (!empty($infoData) && ($infoData['is_solo'] ?? '0') !== '1') {
                $roomData = array_merge($infoData, $stateData);
                $roomData['room_id'] = $id;
                unset($roomData['password']);

                // Guardar temporalmente los IDs para usarlos luego
                $roomData['player_ids'] = $playerIds;
                $roomsTemp[$id] = $roomData;

                // Preparar la lista de jugadores a los que hay que buscar el nombre
                foreach ($playerIds as $pid) {
                    $playerLookups[] = [
                        'roomId' => $id,
                        'playerId' => $pid
                    ];
                }
            }
        }

        if (empty($roomsTemp)) {
            return [];
        }

        // Por orden de creación: el conjunto de Redis no garantiza ninguno y las salas bailarían en la lista
        uasort($roomsTemp, fn ($a, $b) => [$a['created_at'] ?? 0, $a['room_id']] <=> [$b['created_at'] ?? 0, $b['room_id']]);

        // Segundo pipeline: Obtener nombre y personaje de todos los jugadores de golpe
        $namesResult = [];
        if (!empty($playerLookups)) {
            $namesResult = Redis::pipeline(function ($pipe) use ($playerLookups) {
                foreach ($playerLookups as $lookup) {
                    $pipe->hmget("room:{$lookup['roomId']}:player:{$lookup['playerId']}:info", ['username', 'look', 'user_id']);
                }
            });
        }

        $playersInfo = [];
        foreach ($playerLookups as $i => $lookup) {
            $info = $namesResult[$i] ?: [];
            $playersInfo[$lookup['roomId']][$lookup['playerId']] = [
                'name'    => $info['username'] ?? $info[0] ?? null,
                'look'    => CharacterLook::decode($info['look'] ?? $info[1] ?? null),
                'user_id' => $info['user_id'] ?? $info[2] ?? null,
            ];
        }

        // Una sola consulta para el personaje y el nivel de los usuarios registrados
        $userIds = array_filter(array_unique(array_merge(...array_map(
            fn ($players) => array_column($players, 'user_id'),
            array_values($playersInfo)
        ))));
        $users = $userIds
            ? \App\Models\User::select('id', 'look', 'total_xp')->whereIn('id', $userIds)->get()->keyBy('id')
            : collect();

        // Construir la respuesta final uniendo los nombres con sus salas
        $formattedRooms = [];

        foreach ($roomsTemp as $roomId => $roomData) {
            $formattedPlayers = [];

            foreach ($roomData['player_ids'] as $pid) {
                $info = $playersInfo[$roomId][$pid];
                $user = $users->get($info['user_id']);

                $formattedPlayers[] = [
                    'id'    => $pid,
                    'name'  => $info['name'] ?: "ID_{$pid}",
                    'look'  => $info['look'] ?? $user?->look,
                    'level' => $user ? ExperienceService::levelFromXp((int) $user->total_xp) : 1,
                ];
            }

            // Limpiar la clave temporal y asignamos los objetos definitivos
            unset($roomData['player_ids']);
            $roomData['players'] = $formattedPlayers;

            $formattedRooms[] = (new RoomResource($roomData))->resolve();
        }

        return $formattedRooms;
    }

    public function getRoom(string $roomId): array
    {
        // Usar un pipeline para pedir info general y la lista de IDs de un solo golpe
        $responses = Redis::pipeline(function ($pipe) use ($roomId) {
            $pipe->hgetall("room:{$roomId}:info");
            $pipe->hgetall("room:{$roomId}:state");
            $pipe->smembers("room:{$roomId}:players");
        });

        [$infoData, $stateData, $playerIds] = $responses;

        // Si infoData está vacío, la sala no existe
        if (empty($infoData)) {
            throw new RoomException(RoomException::ROOM_NOT_FOUND, "La sala no existe.", 404);
        }

        // Transformar los IDs en objetos [{id, name, look, level}]
        $formattedPlayers = [];
        if (!empty($playerIds)) {
            $namesResponse = Redis::pipeline(function ($pipe) use ($roomId, $playerIds) {
                foreach ($playerIds as $pid) {
                    $pipe->hmget("room:{$roomId}:player:{$pid}:info", ['username', 'look', 'user_id']);
                }
            });

            foreach ($playerIds as $index => $pid) {
                $playerInfo = $namesResponse[$index];
                $name   = $playerInfo['username'] ?? $playerInfo[0] ?? null;
                $look   = CharacterLook::decode($playerInfo['look'] ?? $playerInfo[1] ?? null);
                $userId = $playerInfo['user_id']  ?? $playerInfo[2] ?? null;

                $level = 1;

                // Si es un usuario registrado (no invitado), saca su nivel de la BD, y su personaje si aún no ha empezado la partida.
                if ($userId) {
                    static $cache = [];
                    if (!array_key_exists($userId, $cache)) {
                        $user = \App\Models\User::select('id', 'look', 'total_xp')->find($userId);
                        $cache[$userId] = $user;
                    }

                    $userModel = $cache[$userId];
                    if ($userModel) {
                        $look ??= $userModel->look;
                        $level = ExperienceService::levelFromXp((int) $userModel->total_xp);
                    }
                }

                $formattedPlayers[] = [
                    'id'     => $pid,
                    'name'   => $name ?: "ID_{$pid}",
                    'look'   => $look,
                    'level'  => $level
                ];
            }
        }

        // Construir el resultado
        $room = array_merge($infoData, $stateData);
        $room['room_id'] = $roomId;
        $room['players'] = $formattedPlayers;

        return (new RoomResource($room))->resolve();
    }

    public function createRoom(array $data, string $ownerId, string $ownerName): array
    {
        // De una en una por jugador: varias peticiones a la vez no crean varias salas
        return RoomLock::run("player:{$ownerId}", fn() => $this->create($data, $ownerId, $ownerName));
    }

    private function create(array $data, string $ownerId, string $ownerName): array
    {
        // Usar el ID para comprobar si el jugador ya está en una sala que siga abierta
        $currentRoom = Redis::get("player:{$ownerId}:room");
        if ($currentRoom && Redis::exists("room:{$currentRoom}:info")) {
            throw new RoomException(
                RoomException::ALREADY_IN_ANOTHER_ROOM,
                __('rooms.ya_estas_otra_partida', ['currentRoom' => $currentRoom]),
                400,
                ['otherRoomId' => $currentRoom]
            );
        }

        $roomId = Str::upper(Str::random(6));
        $gameToken = (string) Str::uuid();

        $infoData = [
            'name' => $data['name'],
            'owner_id' => $ownerId,
            'owner_name' => $ownerName,
            'is_private' => $data['is_private'] ? '1' : '0',
            'password' => $data['is_private'] ? Hash::make($data['password']) : '',
            'max_players' => $data['max_players'],
            'turn_timeout' => $data['turn_timeout'],
            'is_debug'    => !empty($data['is_debug']) ? '1' : '0',
            'is_solo'     => !empty($data['is_solo']) ? '1' : '0',
            'can_invite'  => ($data['can_invite'] ?? true) ? '1' : '0',
            'created_at'  => (string) now('UTC')->timestamp,
        ];

        $stateData = [
            'status' => 'waiting',
        ];

        Redis::hmset("room:{$roomId}:info", $infoData);
        Redis::hmset("room:{$roomId}:state", $stateData);
        Redis::sadd("active_rooms", $roomId);

        Redis::setex("player:{$ownerId}:room", 86400, $roomId);
        $playerInfoToSave = [
            'username' => $ownerName,
            'user_id'  => $ownerId,
        ];

        Redis::hmset("room:{$roomId}:player:{$ownerId}:info", $playerInfoToSave);
        // Expiraciones
        Redis::expire("room:{$roomId}:info", 86400);
        Redis::expire("room:{$roomId}:state", 86400);

        Redis::sadd("room:{$roomId}:players", $ownerId);
        Redis::setex("room:{$roomId}:token:{$gameToken}", 86400, $ownerId);
        Redis::expire("room:{$roomId}:players", 86400);

        event(new RoomListUpdated($roomId));
        event(new RoomStateUpdated($roomId));

        $roomDataResponse = array_merge($infoData, $stateData);
        $roomDataResponse['room_id'] = $roomId;
        $roomDataResponse['players'] = [
            [
                'id' => $ownerId,
                'name' => $ownerName
            ]
        ];
        $roomDataResponse['game_token'] = $gameToken;
        unset($roomDataResponse['password']);

        return $roomDataResponse;
    }

    public function updateRoom(string $roomId, array $data, string $userId, bool $isAdmin = false): array
    {
        $infoKey = "room:{$roomId}:info";
        $stateKey = "room:{$roomId}:state";
        $playersKey = "room:{$roomId}:players";

        if (!Redis::exists($infoKey)) {
            throw new \Exception("La sala no existe.", 404);
        }

        $currentInfo = Redis::hgetall($infoKey);
        $currentState = Redis::hgetall($stateKey);

        // Validar que es el dueño o que sea un admin
        if (!$isAdmin && $currentInfo['owner_id'] !== $userId) {
            throw new \Exception("No tienes permiso para editar esta sala.", 403);
        }

        // Validar que la sala no ha empezado
        if ($currentState['status'] !== 'waiting') {
            throw new \Exception("No se puede editar una sala que ya ha comenzado.", 400);
        }

        // Validar aforo vs jugadores actuales
        $currentPlayersCount = Redis::scard($playersKey);
        if ($data['max_players'] < $currentPlayersCount) {
            throw new \Exception("El aforo máximo no puede ser menor a la cantidad de jugadores actuales ({$currentPlayersCount}).", 400);
        }

        $password = $currentInfo['password'];
        if (!$data['is_private']) {
            $password = '';
        } else {
            if (isset($data['keep_password']) && $data['keep_password']) {
                $password = $currentInfo['password'];
            } else {
                $password = Hash::make($data['password']);
            }
        }

        $updatedInfo = [
            'name'         => $data['name'],
            'is_private'   => $data['is_private'] ? '1' : '0',
            'password'     => $password,
            'max_players'  => $data['max_players'],
            'turn_timeout' => $data['turn_timeout'],
            'is_debug'     => isset($data['is_debug']) && $data['is_debug'] ? '1' : '0',
            'can_invite'   => ($data['can_invite'] ?? ($currentInfo['can_invite'] ?? '1') === '1') ? '1' : '0',
        ];

        Redis::hmset($infoKey, $updatedInfo);

        event(new RoomListUpdated($roomId));
        event(new RoomStateUpdated($roomId));

        // Ni siquiera el líder necesita la contraseña cifrada
        return Arr::except(array_merge($currentInfo, $updatedInfo), 'password');
    }

    public function deleteRoom(string $roomId): void
    {
        $roomInfoKey = "room:{$roomId}:info";
        if (!Redis::exists($roomInfoKey)) {
            throw new \Exception("La sala no existe", 404);
        }

        $playerIds = Redis::smembers("room:{$roomId}:players");

        foreach ($playerIds as $playerId) {
            Redis::del("player:{$playerId}:room");
        }

        $this->invites->forget($roomId);

        // Eliminar todas las llaves de la sala usando patrón
        $keys = \App\Support\RoomKeys::matching("room:{$roomId}*");
        if (!empty($keys)) {
            Redis::del($keys);
        }

        // Eliminar de active_rooms
        Redis::srem("active_rooms", $roomId);

        // Avisar a quien siga dentro (sala de espera o partida) de que la sala se ha cerrado
        event(new \App\Events\RoomStateUpdated($roomId, roomClosed: true));
        event(new RoomListUpdated($roomId));
    }
}
