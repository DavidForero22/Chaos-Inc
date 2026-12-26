<?php

namespace Tests\Feature;

use App\Http\Resources\MyDataResource;
use App\Jobs\ResolveLuckChallengeJob;
use App\Jobs\ResolveSabotageJob;
use App\Jobs\ResolveSingleAttackJob;
use App\Services\Game\Actions\GameReactionService;
use App\Services\Game\Engine\PlayerHandService;
use Illuminate\Support\Facades\Redis;
use Tests\Support\GameTestCase;

/** El reloj y el paso de turno, sobre todo cuando alguien no responde o intenta saltarse una espera */
class TurnFlowTest extends GameTestCase
{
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

    public function test_al_resolver_el_reto_se_tiene_el_turno_completo(): void
    {
        $this->blockNextPlayer();
        $color = json_decode(Redis::get('room:R:luck_challenge:2'), true)['correct_color'];

        $this->assertTrue(app(GameReactionService::class)->resolveLuckChallenge('R', 2, $color));
        $this->assertSame('2', $this->turnOf());
        $this->assertSame(60, $this->secondsLeft());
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

    private function blockNextPlayer(): string
    {
        Redis::hset('room:R:player:2:perks', 'is_blocked', 1);
        $this->turns->advanceTurn('R');

        return json_decode(Redis::get('room:R:luck_challenge:2'), true)['challenge_id'];
    }
}
