<?php

namespace Tests\Feature;

use App\Events\RoomStateUpdated;
use App\Http\Resources\GameDataResource;
use App\Jobs\ResolveMultiAttackJob;
use App\Jobs\ResolveSingleAttackJob;
use App\Services\Game\Actions\GameReactionService;
use App\Services\Game\Status\GameFinalizationService;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Redis;
use Mockery;
use Tests\Support\GameTestCase;

/** Lo que el servidor cuenta de cada ataque para que la mesa lo anime */
class AttackSceneTest extends GameTestCase
{
    public function test_un_golpe_directo_se_cuenta_al_jugar_la_carta(): void
    {
        $this->hand(2);
        $this->attack();

        $this->assertSame([[
            'card_id' => 1, 'source' => '1', 'potato' => false,
            'targets' => [['id' => '2', 'result' => 'hit']],
        ]], $this->scenes());
    }

    public function test_el_escudo_se_cuenta_aparte(): void
    {
        $this->hand(2, self::DODGE);
        Redis::hset('room:R:player:2:perks', 'has_shield', '1');
        $this->attack();

        $this->assertSame([['id' => '2', 'result' => 'shielded']], $this->scenes()[0]['targets']);
    }

    public function test_si_se_puede_esquivar_no_se_cuenta_hasta_responder(): void
    {
        [$dodge] = $this->hand(2, self::DODGE);
        $this->attack();
        $this->assertSame([], $this->scenes());

        app(GameReactionService::class)->reactToAttack('R', 2, 'dodge', $dodge);
        $this->assertSame([['id' => '2', 'result' => 'dodged']], $this->scenes()[0]['targets']);
    }

    public function test_si_no_responde_a_tiempo_es_un_golpe(): void
    {
        $this->hand(2, self::DODGE);
        $this->attack();
        $token = Redis::hget('room:R:pending_attack', 'attack_token');
        app()->call([new ResolveSingleAttackJob('R', '1', '2', $token), 'handle']);

        $this->assertSame([['id' => '2', 'result' => 'hit']], $this->scenes()[0]['targets']);
    }

    public function test_el_segundo_ataque_del_turno_es_del_lanzapatatas(): void
    {
        Redis::hset('room:R:player:1:perks', 'has_potato_launcher', 1);
        $this->hand(2);
        $this->attack();
        $this->attack();

        $this->assertSame([false, true], array_column($this->scenes(), 'potato'));
    }

    public function test_la_inspeccion_cuenta_a_cada_uno_cuando_se_resuelve(): void
    {
        $this->hand(2);
        $this->hand(3, self::DODGE);
        [$mass] = $this->hand(1, self::ATTACK_ALL, self::SHIELD);
        $this->play($mass, 1);
        $this->assertSame([['id' => '2', 'result' => 'hit']], $this->scenes()[0]['targets']);
        $this->assertSame(7, $this->scenes()[0]['card_id']);

        $token = json_decode(Redis::get('room:R:pending_multi_attack'), true)['attack_token'];
        app()->call([new ResolveMultiAttackJob('R', $token), 'handle']);
        $this->assertSame([['id' => '3', 'result' => 'hit']], $this->scenes()[1]['targets']);
    }

    public function test_el_golpe_que_cierra_la_partida_viaja_con_la_mesa(): void
    {
        $this->mockFinalize();
        Redis::hset('room:R:player:3:info', 'is_dead', 1);
        Redis::hset('room:R:player:2:info', 'stress', 3);
        $this->hand(2);
        $this->assertNull($this->table()['final_blow']);

        $this->attack();

        $this->assertTrue($this->table()['game_over']);
        $this->assertSame(['card_id' => 1, 'source' => '1', 'potato' => false, 'target' => '2'], $this->table()['final_blow']);
    }

    public function test_sin_golpe_no_hay_golpe_final(): void
    {
        $this->mockFinalize();
        Redis::hset('room:R:player:2:info', 'stress', 3);
        $this->hand(2);
        $this->attack();

        // La becaria se va y el jefe gana por abandono
        app(GameFinalizationService::class)->finalizeVictory('R', 'boss', isDisconnection: true);

        $this->assertTrue($this->table()['game_over']);
        $this->assertNull($this->table()['final_blow']);
    }

    /** Las escenas emitidas hasta ahora, en orden */
    private function scenes(): array
    {
        return Event::dispatched(RoomStateUpdated::class)
            ->map(fn($args) => $args[0]->broadcastWith()['scene'])
            ->filter()
            ->values()
            ->all();
    }

    private function table(): array
    {
        return (new GameDataResource(['roomId' => 'R', 'myPlayerId' => '1']))->toArray(request());
    }

    /** Cerrar de verdad guarda la partida en la base de datos y avisa por el socket */
    private function mockFinalize(): void
    {
        $this->app->bind(GameFinalizationService::class, fn($app) => Mockery::mock(
            GameFinalizationService::class,
            array_map(fn($p) => $app->make($p->getType()->getName()), (new \ReflectionClass(GameFinalizationService::class))->getConstructor()->getParameters()),
        )->makePartial()->shouldReceive('finalize')->andReturnNull()->getMock());
    }
}
