<?php

namespace Tests\Feature;

use App\Jobs\InheritBossRoleJob;
use App\Services\Game\Engine\CombatService;
use App\Services\Game\Status\DisconnectionService;
use App\Services\Game\Status\ReconnectionService;
use Illuminate\Support\Facades\Redis;
use Tests\Support\GameTestCase;

/** El jefe se desconecta: reloj, herencia del cargo y victoria */
class BossDisconnectionTest extends GameTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Es el turno de la becaria, y el cierre de la partida (que guarda en la base de datos) no se ejecuta
        Redis::hset('room:R:state', 'current_turn_player_id', '3');
        Redis::hset('room:R:state', 'finalized', 1);
    }

    public function test_heredar_el_cargo_devuelve_el_tiempo_que_quedaba(): void
    {
        $this->disconnectBoss();
        $this->assertSame(0, $this->secondsLeft());

        $this->travel(10)->seconds();
        $this->graceEnds();

        $this->assertSame('1', Redis::hget('room:R:player:3:info', 'acting_boss'));
        $this->assertSame(50, $this->secondsLeft());
    }

    public function test_el_reloj_vuelve_si_el_jefe_solo_ha_recargado_la_pagina(): void
    {
        $this->disconnectBoss();
        $this->bossReturns();

        $this->assertSame(50, $this->secondsLeft());
        $this->assertFalse(Redis::hget('room:R:player:1:turn_state', 'skip_next_turn'));
    }

    public function test_un_secretario_eliminado_no_hereda_el_cargo(): void
    {
        Redis::sadd('room:R:players', '4');
        Redis::hmset('room:R:player:4:info', ['username' => 'j4', 'role' => 'secretary', 'is_dead' => 1, 'is_online' => 0, 'disconnected_at' => 1, 'acting_boss' => 0]);
        $this->disconnectBoss();
        $this->graceEnds();

        $this->reconnect(4);

        $this->assertSame('1', Redis::hget('room:R:player:3:info', 'acting_boss'));
        $this->assertSame('0', Redis::hget('room:R:player:4:info', 'acting_boss'));
    }

    public function test_un_secretario_vivo_si_hereda_el_cargo(): void
    {
        Redis::sadd('room:R:players', '4');
        Redis::hmset('room:R:player:4:info', ['username' => 'j4', 'role' => 'secretary', 'is_dead' => 0, 'is_online' => 0, 'disconnected_at' => 1, 'acting_boss' => 0]);
        $this->disconnectBoss();
        $this->graceEnds();

        $this->reconnect(4);

        $this->assertSame('0', Redis::hget('room:R:player:3:info', 'acting_boss'));
        $this->assertSame('1', Redis::hget('room:R:player:4:info', 'acting_boss'));
    }

    public function test_nadie_gana_mientras_el_jefe_puede_volver(): void
    {
        $this->disconnectBoss();
        $this->kill(2, by: 3);
        $this->assertNull($this->winner());

        // Vuelve: quedan jefe y becaria, y la partida sigue
        $this->bossReturns();
        $this->assertNull($this->winner());
        $this->assertSame(50, $this->secondsLeft());
    }

    public function test_si_el_jefe_vuelve_sin_rivales_gana(): void
    {
        $this->disconnectBoss();
        $this->kill(2, by: 3);
        $this->kill(3, by: 2);
        $this->assertNull($this->winner());

        $this->bossReturns();
        $this->assertSame('boss', $this->winner());
    }

    public function test_si_el_jefe_no_vuelve_gana_quien_queda(): void
    {
        $this->disconnectBoss();
        $this->kill(2, by: 3);
        $this->graceEnds();

        // La victoria por desconexión da su propio margen antes de cerrarse
        $this->assertNull($this->winner());
        $this->assertSame(1, Redis::exists('room:R:ending_grace_period'));
        app()->call([new \App\Jobs\CheckVictoryJob('R', Redis::get('room:R:ending_grace_period')), 'handle']);
        $this->assertSame('intern', $this->winner());
    }

    public function test_eliminar_al_jefe_desconectado_decide_la_partida(): void
    {
        $this->disconnectBoss();
        $this->kill(1, by: 2);

        $this->assertSame('union', $this->winner());
    }

    private function disconnectBoss(): void
    {
        app(DisconnectionService::class)->processInGameDisconnection('R', 1);
    }

    private function bossReturns(): void
    {
        $this->reconnect(1);
    }

    private function reconnect(int $player): void
    {
        app(ReconnectionService::class)->handleReconnection('R', $player, Redis::hgetall("room:R:player:{$player}:info"));
    }

    private function graceEnds(): void
    {
        app()->call([new InheritBossRoleJob('R', Redis::get('room:R:boss_grace_period')), 'handle']);
    }

    private function kill(int $target, int $by): void
    {
        Redis::hset("room:R:player:{$target}:info", 'stress', $target === 1 ? 4 : 3);
        app(CombatService::class)->applyDamageAndCheck('R', $by, $target);
    }

    private function winner(): ?string
    {
        return Redis::hget('room:R:state', 'winner_role') ?: null;
    }
}
