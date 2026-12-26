<?php

namespace Tests\Support;

use App\Exceptions\GameException;
use App\Services\Game\Actions\GameActionService;
use App\Services\Game\Engine\TurnService;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Redis;
use Tests\TestCase;

/** Una partida en marcha, con Redis en memoria y sin avisos ni tareas en cola */
abstract class GameTestCase extends TestCase
{
    protected const ATTACK = 1;
    protected const DODGE = 3;
    protected const SHIELD = 5;
    protected const ATTACK_ALL = 7;
    protected const SABOTAGE = 9;

    protected TurnService $turns;

    /** Mesa de tres (1 jefe, 2 sindicalista, 3 becaria) en el turno del jefe, con 60 s por turno */
    protected function setUp(): void
    {
        parent::setUp();

        Redis::swap(new FakeRedis());
        Event::fake();
        Queue::fake();
        $this->freezeSecond();

        Redis::set('room:R:turn_order', json_encode(['1', '2', '3']));
        Redis::hset('room:R:info', 'turn_timeout', 60);
        Redis::hmset('room:R:state', [
            'current_turn_player_id' => '1',
            'current_turn_id'        => 'turn_x',
            'turn_expires_at'        => now('UTC')->addSeconds(50)->timestamp,
            'round_number'           => 4,
        ]);

        foreach (['1' => 'boss', '2' => 'union', '3' => 'intern'] as $id => $role) {
            Redis::sadd('room:R:players', $id);
            Redis::hmset("room:R:player:{$id}:info", [
                'username' => "j{$id}", 'role' => $role, 'stress' => 0, 'is_dead' => 0,
                'is_online' => 1, 'is_guest' => 1, 'acting_boss' => 0,
            ]);
        }

        $this->turns = app(TurnService::class);
    }

    /** Deja la mano del jugador solo con esas cartas y devuelve sus identificadores */
    protected function hand(int $player, int ...$cards): array
    {
        $hand = array_map(fn($card, $i) => [
            'id' => "c{$player}_{$i}", 'card_id' => $card, 'type' => $card === self::SHIELD ? 'perk' : 'default',
        ], $cards, array_keys($cards));

        Redis::set("room:R:player:{$player}:hand", json_encode($hand));

        return array_column($hand, 'id');
    }

    protected function play(string $card, int $target, int $player = 1): void
    {
        app(GameActionService::class)->playAction('R', (string) $player, $card, (string) $target);
    }

    protected function attack(): void
    {
        [$attack] = $this->hand(1, self::ATTACK, self::SHIELD);
        $this->play($attack, 2);
    }

    protected function turnOf(): string
    {
        return Redis::hget('room:R:state', 'current_turn_player_id');
    }

    protected function secondsLeft(): int
    {
        $expiresAt = (int) Redis::hget('room:R:state', 'turn_expires_at');

        return $expiresAt ? $expiresAt - now('UTC')->timestamp : 0;
    }

    protected function assertRejected(callable $action): void
    {
        try {
            $action();
        } catch (GameException) {
            $this->addToAssertionCount(1);
            return;
        }

        $this->fail('La acción debía rechazarse.');
    }
}
