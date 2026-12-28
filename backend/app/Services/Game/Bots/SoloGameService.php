<?php
// app/Services/Game/Bots/SoloGameService.php

namespace App\Services\Game\Bots;

use App\Exceptions\GameException;
use App\Models\User;
use App\Services\Admin\RoomService;
use App\Services\Game\LiveGameService;
use App\Services\Game\Status\GameFinalizationService;
use App\Support\CastHelper;
use App\Support\CharacterLook;
use App\Support\SoloRoom;
use Illuminate\Support\Facades\Redis;

/** Partidas de una sola persona contra bots: empezarlas y lo que se le puede pedir a la mesa */
class SoloGameService
{
    public function __construct(
        private readonly RoomService $rooms,
        private readonly LiveGameService $liveGame,
        private readonly BotDirector $director,
        private readonly GameFinalizationService $finalization,
    ) {}

    /** Abre una sala, sienta a los bots y reparte. Devuelve la sala, con el token de la persona */
    public function start(User $user, int $players): array
    {
        // La anterior sigue abierta unos segundos para enseñar el resultado: no hay que esperar
        $previous = Redis::get("player:{$user->id}:room");
        if ($previous && SoloRoom::is($previous) && Redis::hget("room:{$previous}:state", 'game_over') === '1') {
            $this->finalization->destroyRoom($previous);
        }

        $room = $this->rooms->createRoom([
            'name'         => __('rooms.partida_contra_bots'),
            'is_private'   => false,
            'max_players'  => $players,
            'turn_timeout' => 60, // Solo cuenta para los bots, por si alguno se quedara parado
            'is_solo'      => true,
        ], (string) $user->id, $user->username);

        $roomId = $room['room_id'];
        $this->seatBots($roomId, $players - 1, $user->username);

        // Ocupa el sitio del primer vistazo: los bots esperan a que la persona haya visto su rol
        $this->director->scheduleLook($roomId, config('game.bots.start_wait'));
        $this->liveGame->startGame($roomId, (string) $user->id);

        return $room;
    }

    /** La persona ya ha visto su rol: los bots pueden empezar */
    public function begin(string $roomId): void
    {
        if (SoloRoom::is($roomId)) {
            $this->director->scheduleLook($roomId, 1);
        }
    }

    /** Con la persona eliminada: ver el resto a cámara rápida o saltar al resultado */
    public function hurry(string $roomId, string $playerId, bool $toTheEnd): void
    {
        $isDead = CastHelper::toBool(Redis::hget("room:{$roomId}:player:{$playerId}:info", 'is_dead') ?: 0);

        if (!SoloRoom::is($roomId) || !$isDead) {
            throw new GameException(GameException::INVALID_ACTION, __('game.solo_al_quedar_eliminado'), 422);
        }

        Redis::hset("room:{$roomId}:state", 'bots_fast', 1);

        if ($toTheEnd) {
            $this->director->skipToEnd($roomId);
        }

        // Si no ha dado tiempo a terminar, siguen a cámara rápida
        $this->director->scheduleLook($roomId, config('game.bots.fast_pace'));
    }

    /**
     * Los bots llevan números negativos: el motor trabaja con números y así no coinciden con ninguna cuenta.
     */
    private function seatBots(string $roomId, int $count, string $avoidedName): void
    {
        $tempers = array_keys(config('game.bots.tempers'));
        shuffle($tempers);
        $names = array_map(
            fn(array $list) => collect($list)->reject(fn($name) => mb_strtolower($name) === mb_strtolower($avoidedName))->shuffle()->all(),
            config('game.bots.names')
        );

        for ($i = 1; $i <= $count; $i++) {
            $look = CharacterLook::steel(CharacterLook::forId(random_int(1, PHP_INT_MAX >> 32)));

            Redis::hmset("room:{$roomId}:player:-{$i}:info", [
                'username' => array_pop($names[$look['gender']]),
                'user_id'  => '',
                'look'     => json_encode($look),
                'is_bot'   => 1,
                'temper'   => $tempers[$i % count($tempers)],
            ]);
            Redis::sadd("room:{$roomId}:players", "-{$i}");
        }

        Redis::hset("room:{$roomId}:info", 'has_bots', 1);
    }
}
