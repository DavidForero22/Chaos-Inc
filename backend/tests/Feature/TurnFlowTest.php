<?php

namespace Tests\Feature;

use App\Exceptions\GameException;
use App\Http\Resources\MyDataResource;
use App\Jobs\ResolveLuckChallengeJob;
use App\Jobs\ResolveSabotageJob;
use App\Jobs\ResolveSingleAttackJob;
use App\Services\Game\Actions\GameActionService;
use App\Services\Game\Actions\GameReactionService;
use App\Services\Game\Engine\PlayerHandService;
use App\Services\Game\Engine\TurnService;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Redis;
use Tests\Support\FakeRedis;
use Tests\TestCase;

/** El reloj y el paso de turno, sobre todo cuando alguien no responde o intenta saltarse una espera */
class TurnFlowTest extends TestCase
{
    private const ATTACK = 1;
    private const DODGE = 3;
    private const SHIELD = 5;
    private const ATTACK_ALL = 7;
    private const SABOTAGE = 9;

    private TurnService $turns;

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

    public function test_el_reloj_sigue_si_el_atacado_no_responde(): void
    {
        $this->hand(2, self::DODGE);
        $this->attack();
        $this->assertSame(0, $this->secondsLeft());

        $token = Redis::hget('room:R:pending_attack', 'attack_token');
        app()->call([new ResolveSingleAttackJob('R', '1', '2', $token), 'handle']);

        $this->assertSame('1', Redis::hget('room:R:player:2:info', 'stress'));
        $this->assertSame(50, $this->secondsLeft());
    }

    public function test_el_reloj_sigue_si_el_saboteado_se_queda_sin_cartas(): void
    {
        $this->hand(2, self::SHIELD);
        [$sabotage] = $this->hand(1, self::SABOTAGE, self::SHIELD);
        $this->play($sabotage, 2);
        $this->hand(2);

        $id = Redis::hget('room:R:player:2:turn_state', 'sabotage_id');
        app()->call([new ResolveSabotageJob('R', '2', $id), 'handle']);

        $this->assertSame(50, $this->secondsLeft());
    }

    /** El atacante se desconecta con el ataque sin resolver: el siguiente conserva su propio tiempo */
    public function test_el_siguiente_no_hereda_el_tiempo_del_atacante(): void
    {
        $this->hand(2, self::DODGE);
        $this->attack();
        $this->turns->advanceTurn('R');

        app(GameReactionService::class)->reactToAttack('R', 2, 'accept');

        $this->assertSame('2', $this->turnOf());
        $this->assertSame(60, $this->secondsLeft());
    }

    public function test_se_puede_atacar_en_el_turno_siguiente_aunque_el_anterior_acabara_solo(): void
    {
        $this->hand(2);
        $this->attack();
        $this->assertSame('1', Redis::hget('room:R:player:1:turn_state', 'single_attack_used_this_turn'));

        // Los tres turnos acaban sin pasar por «Terminar turno»
        foreach (range(1, 3) as $_) {
            $this->turns->advanceTurn('R');
        }

        $this->assertSame('1', $this->turnOf());
        $this->hand(2); // Sin lo que haya robado: podría ser una Evasión
        $this->attack();
        $this->assertSame('2', Redis::hget('room:R:player:2:info', 'stress'));
    }

    public function test_con_el_reto_sin_resolver_no_se_puede_hacer_nada(): void
    {
        $challengeId = $this->blockNextPlayer();
        [$shield] = $this->hand(2, self::SHIELD);

        $this->assertRejected(fn() => $this->play($shield, 2, 2));
        $this->assertRejected(fn() => app(PlayerHandService::class)->discardCards('R', 2, [$shield]));
        $this->assertRejected(fn() => app(PlayerHandService::class)->discardPerks('R', 2, ['has_luck']));
        $this->assertRejected(fn() => $this->turns->endTurn('R', '2'));

        app()->call([new ResolveLuckChallengeJob('R', '2', $challengeId), 'handle']);
        $this->assertSame('3', $this->turnOf());
    }

    public function test_un_reto_de_un_turno_anterior_no_salta_a_nadie(): void
    {
        $challengeId = $this->blockNextPlayer();
        $this->turns->advanceTurn('R');
        $this->assertFalse((bool) Redis::exists('room:R:luck_challenge:2'));

        // Aunque la clave siguiera ahí
        Redis::set('room:R:luck_challenge:2', json_encode(['correct_color' => 'red', 'challenge_id' => $challengeId]));
        app()->call([new ResolveLuckChallengeJob('R', '2', $challengeId), 'handle']);

        $this->assertSame('3', $this->turnOf());
    }

    public function test_con_un_ataque_masivo_pendiente_el_atacante_espera(): void
    {
        $this->hand(2, self::DODGE);
        $this->hand(3, self::DODGE);
        [$mass, $shield] = $this->hand(1, self::ATTACK_ALL, self::SHIELD);
        $this->play($mass, 1);

        $this->assertRejected(fn() => $this->play($shield, 1));
        $this->assertRejected(fn() => $this->turns->endTurn('R', '1'));
        $this->assertRejected(fn() => app(PlayerHandService::class)->discardCards('R', 1, [$shield]));

        $me = (new MyDataResource([
            'playerId' => '1', 'playerName' => 'j1', 'pendingAttack' => null, 'inLuckChallenge' => false,
            'pendingMultiAttack' => json_decode(Redis::get('room:R:pending_multi_attack'), true),
            'myData' => Redis::hgetall('room:R:player:1:info'),
        ]))->toArray(request());
        $this->assertTrue($me['combat_state']['is_attacking_multi']);

        app(GameReactionService::class)->reactToMultiAttack('R', 2, 'accept');
        app(GameReactionService::class)->reactToMultiAttack('R', 3, 'accept');
        $this->assertSame(50, $this->secondsLeft());
        $this->play($shield, 1);
    }

    /** Deja la mano del jugador solo con esas cartas y devuelve sus identificadores */
    private function hand(int $player, int ...$cards): array
    {
        $hand = array_map(fn($card, $i) => [
            'id' => "c{$player}_{$i}", 'card_id' => $card, 'type' => $card === self::SHIELD ? 'perk' : 'default',
        ], $cards, array_keys($cards));

        Redis::set("room:R:player:{$player}:hand", json_encode($hand));

        return array_column($hand, 'id');
    }

    private function play(string $card, int $target, int $player = 1): void
    {
        app(GameActionService::class)->playAction('R', (string) $player, $card, (string) $target);
    }

    private function attack(): void
    {
        [$attack] = $this->hand(1, self::ATTACK, self::SHIELD);
        $this->play($attack, 2);
    }

    private function blockNextPlayer(): string
    {
        Redis::hset('room:R:player:2:perks', 'is_blocked', 1);
        $this->turns->advanceTurn('R');

        return json_decode(Redis::get('room:R:luck_challenge:2'), true)['challenge_id'];
    }

    private function turnOf(): string
    {
        return Redis::hget('room:R:state', 'current_turn_player_id');
    }

    private function secondsLeft(): int
    {
        $expiresAt = (int) Redis::hget('room:R:state', 'turn_expires_at');

        return $expiresAt ? $expiresAt - now('UTC')->timestamp : 0;
    }

    private function assertRejected(callable $action): void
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
