<?php

namespace Tests\Feature;

use App\Events\RoomStateUpdated;
use App\Exceptions\GameException;
use App\Jobs\AutoEndTurnJob;
use App\Jobs\BotMoveJob;
use App\Models\Game;
use App\Services\Admin\AnalyticsService;
use App\Services\Admin\RoomService;
use App\Services\Game\Bots\BotDirector;
use App\Services\Game\Bots\BotMemory;
use App\Services\Game\Bots\SoloGameService;
use App\Services\Game\Engine\TurnService;
use App\Services\Game\LiveGameService;
use App\Services\Game\Status\DisconnectionService;
use App\Services\Game\Status\GameFinalizationService;
use App\Support\CharacterLook;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Redis;
use Tests\Support\BotTestCase;
use Tests\Support\FakeRedis;

/** Una persona contra bots, con el motor de verdad y Redis en memoria */
class SoloGameTest extends BotTestCase
{
    public function test_se_sientan_bots_con_nombre_personaje_y_caracter(): void
    {
        $id   = $this->startGame(6);
        $game = $this->table($id);

        $this->assertTrue($game['is_solo']);
        $this->assertCount(5, $game['opponents']);
        $this->assertCount(5, array_unique(array_filter(array_column($game['opponents'], 'name'))));
        $this->assertNotContains('Chelo', array_column($game['opponents'], 'name'));
        $this->assertCount(5, array_filter(array_column($game['opponents'], 'look')));

        // Son de chapa: su color no es ninguno de los que puede llevar una persona
        foreach ($game['opponents'] as $bot) {
            $this->assertNotContains($bot['look']['skin'], CharacterLook::PIECES['skin']);
        }

        foreach ([1, 2, 3, 4, 5] as $n) {
            $this->assertNotNull(config('game.bots.tempers.' . Redis::hget("room:{$id}:player:-{$n}:info", 'temper')));
        }
    }

    public function test_no_sale_en_la_lista_de_salas(): void
    {
        $this->startGame();

        $this->assertSame([], array_values(app(RoomService::class)->getAllRooms()));
    }

    public function test_la_persona_juega_sin_reloj_y_los_bots_con_el(): void
    {
        $id = $this->startGame();

        $this->giveTurnTo($id, $this->me);
        $this->assertSame('0', Redis::hget("room:{$id}:state", 'turn_expires_at'));

        // Tampoco vuelve a correr después de una pausa
        app(TurnService::class)->pauseTurnTimer($id);
        app(TurnService::class)->resumeTurnTimer($id);
        $this->assertSame('0', Redis::hget("room:{$id}:state", 'turn_expires_at'));

        Queue::fake();
        $this->giveTurnTo($id, '-1');
        $this->assertGreaterThan(0, (int) Redis::hget("room:{$id}:state", 'turn_expires_at'));
        Queue::assertPushed(AutoEndTurnJob::class, 1);
    }

    public function test_esperan_a_que_la_persona_vea_su_rol(): void
    {
        $id = $this->startGame();
        Queue::assertPushed(BotMoveJob::class, fn($job) => $job->delay === config('game.bots.start_wait'));

        Queue::fake();
        event(new RoomStateUpdated($id));
        Queue::assertNothingPushed();

        app(SoloGameService::class)->begin($id);
        Queue::assertPushed(BotMoveJob::class, fn($job) => $job->delay === 1);
    }

    public function test_un_vistazo_sustituido_por_otro_no_juega(): void
    {
        $id = $this->startGame();
        $this->giveTurnTo($id, '-1');
        app(SoloGameService::class)->begin($id);
        $before = $this->snapshot($id);

        app(BotDirector::class)->look($id, 'look_viejo');
        $this->assertSame($before, $this->snapshot($id));

        app(BotDirector::class)->look($id, Redis::get("room:{$id}:bot_look"));
        $this->assertNotSame($before, $this->snapshot($id));
    }

    public function test_no_juegan_por_la_persona(): void
    {
        $id = $this->startGame();
        $this->giveTurnTo($id, $this->me);

        $this->assertFalse(app(BotDirector::class)->move($id));
    }

    public function test_un_bot_responde_al_ataque_de_la_persona(): void
    {
        $id = $this->startGame();
        $this->giveTurnTo($id, $this->me);
        Redis::set("room:{$id}:turn_order", json_encode([$this->me, '-1', '-2', '-3', '-4']));
        Redis::set("room:{$id}:player:{$this->me}:hand", json_encode([['id' => 'golpe', 'card_id' => 1, 'type' => 'attack'], ['id' => 'otra', 'card_id' => 5, 'type' => 'perk']]));
        Redis::set("room:{$id}:player:-1:hand", json_encode([['id' => 'evasion', 'card_id' => 3, 'type' => 'default']]));
        Redis::hset("room:{$id}:player:-1:info", 'temper', 'prudente');

        app(\App\Services\Game\Actions\GameActionService::class)->playAction($id, $this->me, 'golpe', '-1');
        $this->assertNotEmpty(Redis::hgetall("room:{$id}:pending_attack"));

        $this->assertTrue(app(BotDirector::class)->move($id));
        $this->assertEmpty(Redis::hgetall("room:{$id}:pending_attack"));
        $this->assertSame('0', (string) Redis::hget("room:{$id}:player:-1:info", 'stress'));
        // Y se lo apunta
        $this->assertSame([$this->me, '-1'], [app(BotMemory::class)->deeds($id)[0]['from'], app(BotMemory::class)->deeds($id)[0]['to']]);
    }

    public function test_los_roles_ocultos_tampoco_los_ven_los_bots(): void
    {
        $id    = $this->startGame();
        $view  = app(LiveGameService::class)->getPlayerData($id, '-1');
        $roles = array_column($view['game']->resolve()['opponents'], 'role');

        $this->assertSame([], array_diff($roles, ['boss', 'hidden']));
    }

    public function test_varias_partidas_llegan_al_final_y_se_guardan_como_partidas_con_bots(): void
    {
        foreach ([5, 6, 5, 6] as $players) {
            Redis::swap(new FakeRedis());
            $id = $this->startGame($players);
            // La persona también juega sola
            Redis::hmset("room:{$id}:player:{$this->me}:info", ['is_bot' => 1, 'temper' => 'impulsivo']);

            for ($i = 0; $i < 800 && app(BotDirector::class)->move($id); $i++);

            $this->assertSame('1', Redis::hget("room:{$id}:state", 'game_over'));
            $this->assertContains(Redis::hget("room:{$id}:state", 'winner_role'), ['boss', 'union', 'intern']);
        }

        $this->assertGreaterThan(0, DB::table('user_discovered_cards')->where('user_id', $this->user->id)->count());
        $this->assertSame([4, 5, 4, 5], DB::table('games')->orderBy('id')->pluck('bots')->map(fn($n) => (int) $n)->all());
        $this->assertSame(4, DB::table('game_user')->where('user_id', $this->user->id)->where('is_bot', false)->count());
        $this->assertSame(18, DB::table('game_user')->whereNull('user_id')->where('is_bot', true)->count());
        $this->assertGreaterThanOrEqual(4 * 9, $this->user->fresh()->total_xp);
    }

    public function test_da_el_30_por_ciento_de_la_experiencia_y_todos_los_logros(): void
    {
        $id = $this->startGame();
        $this->giveRole($id, $this->me, 'boss');
        Redis::hmset("room:{$id}:player:{$this->me}:stats", ['eliminations' => 2, 'damage_dealt' => 9]);

        app(GameFinalizationService::class)->finalizeVictory($id, 'boss');

        // 30 por ganar, 12 por dos eliminaciones y 5 (4,5) por ser quien más daño hace
        $this->assertSame(47, $this->user->fresh()->total_xp);
        $this->assertDatabaseHas('achievement_user', ['user_id' => $this->user->id, 'achievement_id' => 'ach_win_boss']);
    }

    public function test_no_cuentan_en_las_estadisticas_del_panel(): void
    {
        $id = $this->startGame();
        app(GameFinalizationService::class)->finalizeVictory($id, 'union');
        Game::create(['winner_role' => 'boss', 'total_rounds' => 5, 'total_eliminations' => 2, 'duration_seconds' => 700]);

        $stats = app(AnalyticsService::class)->getDashboardData(0);
        $this->assertSame([100.0, 0.0], [$stats['win_rate']['boss'], $stats['win_rate']['union']]);
        $this->assertSame(1, $stats['duration']['count']);
        $this->assertSame(0, array_sum(array_column($stats['players_per_game'], 'games')));
        // Pero la persona sí ha jugado
        $this->assertSame(1, $stats['retention']['activePlayers']);
    }

    public function test_se_puede_empezar_otra_nada_mas_terminar(): void
    {
        $first = $this->startGame();
        Redis::hset("room:{$first}:state", 'game_over', 1);
        $second = $this->startGame();

        $this->assertSame(0, Redis::exists("room:{$first}:state"));
        $this->assertSame($second, Redis::get("player:{$this->me}:room"));
    }

    public function test_un_invitado_no_guarda_progreso(): void
    {
        $this->user->forceFill(['is_guest' => true])->save();
        $id = $this->startGame();
        Redis::sadd("room:{$id}:player:{$this->me}:new_cards", 1);

        app(GameFinalizationService::class)->finalizeVictory($id, 'boss');
        $this->assertSame(0, DB::table('user_discovered_cards')->count());
        $this->assertSame(0, DB::table('achievement_user')->count());
        $this->assertSame(0, $this->user->fresh()->total_xp);
    }

    public function test_solo_se_acelera_al_quedar_eliminado(): void
    {
        $id = $this->startGame();

        try {
            app(SoloGameService::class)->hurry($id, $this->me, toTheEnd: false);
            $this->fail('Se ha podido acelerar con la persona en juego');
        } catch (GameException) {
        }

        $this->eliminate($id, $this->me);
        Queue::fake();
        app(SoloGameService::class)->hurry($id, $this->me, toTheEnd: false);
        Queue::assertPushed(BotMoveJob::class, fn($job) => $job->delay === config('game.bots.fast_pace'));
    }

    public function test_saltar_al_resultado_termina_la_partida(): void
    {
        $id = $this->startGame();
        $this->eliminate($id, $this->me);
        $this->giveTurnTo($id, '-1');

        app(SoloGameService::class)->hurry($id, $this->me, toTheEnd: true);

        $this->assertNull(RoomStateUpdated::$mutedRoom);
        $this->assertTrue(Redis::hget("room:{$id}:state", 'game_over') === '1' || !$this->isDead($id));
    }

    public function test_si_la_persona_abandona_en_pie_la_sala_desaparece_sin_guardarse(): void
    {
        $id = $this->startGame();
        app(DisconnectionService::class)->processInGameDisconnection($id, (int) $this->me);

        $this->assertSame(0, Redis::exists("room:{$id}:state"));
        $this->assertNull(Redis::get("player:{$this->me}:room"));
        $this->assertSame(0, DB::table('games')->count());
    }

    public function test_si_se_va_ya_eliminada_los_bots_terminan_y_se_guarda_su_resultado(): void
    {
        $id = $this->startGame();
        $this->eliminate($id, $this->me);
        $this->giveTurnTo($id, '-1');

        app(DisconnectionService::class)->processInGameDisconnection($id, (int) $this->me);

        $this->assertSame('1', Redis::hget("room:{$id}:state", 'game_over'));
        $this->assertDatabaseHas('game_user', ['user_id' => $this->user->id, 'is_dead' => 1]);
        $this->assertGreaterThanOrEqual(9, $this->user->fresh()->total_xp);
    }

    public function test_cerrar_una_sala_no_saca_de_la_siguiente(): void
    {
        $id = $this->startGame();
        Redis::set("player:{$this->me}:room", 'OTRA');
        app(GameFinalizationService::class)->destroyRoom($id);

        $this->assertSame('OTRA', Redis::get("player:{$this->me}:room"));
    }

    public function test_por_la_web(): void
    {
        $this->user->forceFill(['is_guest' => true])->save();
        $this->actingAs($this->user, 'sanctum');

        $this->postJson('/api/v1/solo', ['players' => 7])->assertStatus(422);
        $room = $this->postJson('/api/v1/solo', ['players' => 5])->assertCreated()->json();
        $this->postJson('/api/v1/solo', ['players' => 5])->assertStatus(400)->assertJsonPath('type', 'ALREADY_IN_ANOTHER_ROOM');

        $url = "/api/v1/rooms/{$room['room_id']}/pace";
        $this->postJson($url, ['pace' => 'begin'])->assertUnauthorized();
        $this->postJson($url, ['pace' => 'begin'], ['X-Game-Token' => $room['game_token']])->assertOk()->assertJsonPath('game.is_solo', true);
        $this->postJson($url, ['pace' => 'end'], ['X-Game-Token' => $room['game_token']])->assertStatus(422);
    }

    private function startGame(int $players = 5): string
    {
        return app(SoloGameService::class)->start($this->user, $players)['room_id'];
    }

    private function table(string $id): array
    {
        return app(LiveGameService::class)->getPlayerData($id, $this->me)['game']->resolve();
    }

    private function isDead(string $id): bool
    {
        return Redis::hget("room:{$id}:player:{$this->me}:info", 'is_dead') === '1';
    }

    private function snapshot(string $id): array
    {
        return [Redis::hgetall("room:{$id}:state"), Redis::get("room:{$id}:player:-1:hand")];
    }
}
