<?php
// app/Services/Game/Bots/BotDirector.php

namespace App\Services\Game\Bots;

use App\Events\RoomStateUpdated;
use App\Exceptions\GameException;
use App\Exceptions\RoomException;
use App\Jobs\BotMoveJob;
use App\Services\Game\Actions\GameActionService;
use App\Services\Game\Actions\GameReactionService;
use App\Services\Game\Engine\PlayerHandService;
use App\Services\Game\Engine\TurnService;
use App\Services\Game\LiveGameService;
use App\Support\RoomLogger;
use App\Support\SoloRoom;
use Illuminate\Support\Facades\Redis;

/**
 * Mueve a los bots. Cada vez que cambia algo en una mesa con bots queda programado un vistazo
 * (BotMoveJob): si le toca a uno, hace una sola cosa, que a su vez cambia la mesa y programa el
 * siguiente. Usan el mismo motor que las personas, con las mismas comprobaciones.
 */
class BotDirector
{
    /** Tope de jugadas al saltar al resultado; una partida entera ronda las cien */
    private const MAX_SKIPPED_MOVES = 600;
    private const MAX_SKIPPING_SECONDS = 8;

    public function __construct(
        private readonly BotMemory $memory,
        private readonly LiveGameService $liveGame,
        private readonly GameActionService $actions,
        private readonly GameReactionService $reactions,
        private readonly PlayerHandService $hands,
        private readonly TurnService $turns,
    ) {}

    /** Oye los avisos de todas las mesas; en las que no tienen bots no hace nada */
    public function onTableChanged(RoomStateUpdated $event): void
    {
        if (!SoloRoom::hasBots($event->roomId) || Redis::hget("room:{$event->roomId}:state", 'status') !== 'in_game') {
            return;
        }

        if ($event->cardAction) {
            $this->memory->remember($event->roomId, $event->cardAction);
        }

        // Al saltar al resultado no hay pausas: skipToEnd ya va encadenando las jugadas
        if (RoomStateUpdated::$mutedRoom !== $event->roomId && !Redis::exists($this->lookKey($event->roomId))) {
            $this->scheduleLook($event->roomId, $this->pace($event->roomId));
        }
    }

    /** Programa el próximo vistazo a la mesa. Si había otro esperando, deja de valer */
    public function scheduleLook(string $roomId, int $seconds): void
    {
        $token = uniqid('look_', true);
        // Caduca poco después: si la tarea se perdiera, el siguiente cambio de la mesa programa otra
        Redis::setex($this->lookKey($roomId), $seconds + 15, $token);

        BotMoveJob::dispatch($roomId, $token)->delay($seconds);
    }

    public function look(string $roomId, string $token): void
    {
        $current = Redis::get($this->lookKey($roomId));

        if ($current && $current !== $token) {
            return;
        }

        // Antes de jugar: el aviso de la jugada tiene que poder programar el siguiente
        Redis::del($this->lookKey($roomId));
        $this->move($roomId);
    }

    /** Termina la partida del tirón, sin enseñar las jugadas. Para si vuelve a tocarle a una persona */
    public function skipToEnd(string $roomId): void
    {
        $deadline = microtime(true) + self::MAX_SKIPPING_SECONDS;
        RoomStateUpdated::$mutedRoom = $roomId;

        try {
            for ($i = 0; $i < self::MAX_SKIPPED_MOVES && microtime(true) < $deadline && $this->move($roomId); $i++);
        } finally {
            RoomStateUpdated::$mutedRoom = null;
        }

        event(new RoomStateUpdated($roomId));
    }

    /** Hace lo que le toque a un bot. Devuelve false si la mesa espera a una persona o ha terminado */
    public function move(string $roomId): bool
    {
        [$duty, $botId] = $this->nextDuty($roomId) ?? [null, null];

        if (!$duty) {
            return false;
        }

        try {
            match ($duty) {
                'attack'   => $this->answer($roomId, $botId, $this->reactions->reactToAttack(...)),
                'mass'     => $this->answer($roomId, $botId, $this->reactions->reactToMultiAttack(...)),
                'sabotage' => $this->reactions->resolveSabotage($roomId, (int) $botId, (string) $this->brain($roomId, $botId)->leastUseful()),
                'luck'     => $this->reactions->resolveLuckChallenge($roomId, (int) $botId, ['red', 'blue', 'green', 'yellow'][random_int(0, 3)]),
                'turn'     => $this->play($roomId, $botId),
            };
        } catch (GameException | RoomException $e) {
            // Una jugada que el motor rechaza no puede parar la mesa
            RoomLogger::info($roomId, "BotDirector.php::move - Jugada rechazada al bot {$botId} ({$duty}): {$e->getMessage()}");

            if ($duty === 'turn') {
                $this->hands->enforceHandLimit($roomId, (int) $botId);
                $this->turns->advanceTurn($roomId);
                event(new RoomStateUpdated($roomId));
            } else {
                // La espera caduca sola a los 18 s (ResolveSingleAttackJob y compañía)
                return false;
            }
        }

        return true;
    }

    /** @return array{0: string, 1: string}|null Qué hay que resolver y qué bot lo hace */
    private function nextDuty(string $roomId): ?array
    {
        $state = Redis::hgetall("room:{$roomId}:state");

        if (($state['status'] ?? '') !== 'in_game' || ($state['game_over'] ?? '0') === '1') {
            return null;
        }

        $ifBot = fn(string $duty, mixed $playerId) => SoloRoom::isBot($roomId, (string) $playerId) ? [$duty, (string) $playerId] : null;

        if ($attack = Redis::hgetall("room:{$roomId}:pending_attack")) {
            return $ifBot('attack', $attack['target']);
        }

        $massAttack = json_decode(Redis::get("room:{$roomId}:pending_multi_attack") ?: 'null', true);
        if (!empty($massAttack['targets'])) {
            foreach ($massAttack['targets'] as $target) {
                if ($duty = $ifBot('mass', $target)) {
                    return $duty;
                }
            }

            return null;
        }

        if ($sabotaged = Redis::get("room:{$roomId}:pending_sabotage")) {
            return $ifBot('sabotage', $sabotaged);
        }

        $current = (string) ($state['current_turn_player_id'] ?? '');

        return $ifBot(Redis::exists("room:{$roomId}:luck_challenge:{$current}") ? 'luck' : 'turn', $current);
    }

    private function answer(string $roomId, string $botId, callable $react): void
    {
        $dodge = $this->brain($roomId, $botId)->dodge();

        $react($roomId, (int) $botId, $dodge ? 'dodge' : 'accept', $dodge);
    }

    /** Juega una carta. Si después no quiere jugar ninguna más, termina el turno sin otra pausa */
    private function play(string $roomId, string $botId): void
    {
        $brain = $this->brain($roomId, $botId);

        if ($play = $brain->nextPlay()) {
            $this->actions->playAction($roomId, $botId, $play['card'], $play['target'], $play['perk'], $play['sacrifice']);

            if ($this->nextDuty($roomId) !== ['turn', $botId]) {
                return;
            }

            $brain = $this->brain($roomId, $botId);
            if ($brain->nextPlay()) {
                return;
            }
        }

        if ($leftovers = $brain->leftovers()) {
            $this->hands->discardCards($roomId, (int) $botId, $leftovers);
        }

        $this->turns->endTurn($roomId, $botId);
    }

    private function brain(string $roomId, string $botId): BotBrain
    {
        $view = $this->liveGame->getPlayerData($roomId, $botId);

        return new BotBrain(
            ['me' => $view['me']->resolve(), 'game' => $view['game']->resolve()],
            $this->memory->deeds($roomId),
            (string) Redis::hget("room:{$roomId}:player:{$botId}:info", 'temper'),
        );
    }

    private function pace(string $roomId): int
    {
        if (Redis::hget("room:{$roomId}:state", 'bots_fast') === '1') {
            return config('game.bots.fast_pace');
        }

        if (SoloRoom::is($roomId)) {
            return config('game.bots.pace');
        }

        // En una sala normal nadie avisa de que ha visto su rol: se deja un margen para mirarlo
        $dealtFor = now('UTC')->timestamp - (int) Redis::hget("room:{$roomId}:state", 'started_at');
        $pace     = config($this->isAnyPersonStanding($roomId) ? 'game.bots.pace' : 'game.bots.fast_pace');

        return max($pace, config('game.bots.role_wait') - $dealtFor);
    }

    /** Si queda alguna persona en juego. Cuando solo miran, los bots van a cámara rápida */
    private function isAnyPersonStanding(string $roomId): bool
    {
        foreach (Redis::smembers("room:{$roomId}:players") as $id) {
            if (!SoloRoom::isBotId($id) && Redis::hget("room:{$roomId}:player:{$id}:info", 'is_dead') !== '1') {
                return true;
            }
        }

        return false;
    }

    private function lookKey(string $roomId): string
    {
        return "room:{$roomId}:bot_look";
    }
}
