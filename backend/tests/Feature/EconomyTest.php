<?php

namespace Tests\Feature;

use App\Events\GameFinalized;
use App\Services\Admin\UserService;
use App\Services\Auth\AccountAnonymizer;
use App\Services\Game\Bots\SoloGameService;
use App\Services\Game\Engine\AchievementService;
use App\Services\Game\Engine\AchievementTracker;
use App\Services\Game\Engine\CoinService;
use App\Services\Game\Engine\ExperienceService;
use App\Services\Game\Status\GameFinalizationService;
use App\Support\CharacterLook;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Redis;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\BotTestCase;

/** Monedas: lo que paga cada partida, los pagos únicos y la compra de piezas */
class EconomyTest extends BotTestCase
{
    #[DataProvider('games')]
    public function test_lo_que_paga_una_partida(array $player, bool $mvp, int $people, ?int $seconds, array $expected): void
    {
        $pay = CoinService::forMatch($player, $mvp, ExperienceService::shareFor($people), $seconds);

        $this->assertSame($expected, [$pay['finish'], $pay['win'], $pay['eliminations']['coins'], $pay['mvp'], $pay['short']]);
    }

    public static function games(): array
    {
        $won  = ['has_won' => true, 'eliminations' => 2];
        $lost = ['has_won' => false, 'eliminations' => 0];

        return [
            'gana con todo'                 => [$won, true, 3, 1200, [40, 40, 20, 10, false]],
            'pierde sin nada'               => [$lost, false, 6, 1200, [40, 0, 0, 0, false]],
            'dos personas'                  => [$won, true, 2, 1200, [26, 26, 13, 7, false]],
            'una persona'                   => [$won, true, 1, 1200, [12, 12, 6, 3, false]],
            'media jornada'                 => [$won, true, 3, 299, [20, 20, 10, 5, true]],
            'cinco minutos justos'          => [$won, true, 3, 300, [40, 40, 20, 10, false]],
            'una persona y media jornada'   => [$won, true, 1, 180, [6, 6, 3, 2, true]],
            'sin duración, entera'          => [$lost, false, 3, null, [40, 0, 0, 0, false]],
            'una de las dos era de su bando' => [[...$won, 'feats' => ['killed:7' => 1, 'killed_own:7' => 1, 'killed:8' => 1]], false, 3, 1200, [40, 40, 10, 0, false]],
        ];
    }

    #[DataProvider('sides')]
    public function test_se_apunta_a_quien_elimina_a_los_suyos(array $attacker, array $target, int $stress, bool $own): void
    {
        Redis::hmset('room:ABC123:player:1:info', $attacker);
        Redis::hmset('room:ABC123:player:2:info', $target);
        app(AchievementTracker::class)->damageDealt('ABC123', 1, 2, $stress, 4, false);

        $this->assertSame($own, (bool) Redis::hexists('room:ABC123:player:1:stats', 'killed_own:2'));
    }

    public static function sides(): array
    {
        return [
            'jefe y secretario'          => [['role' => 'boss'], ['role' => 'secretary'], 4, true],
            'secretario y jefe interino' => [['role' => 'secretary'], ['role' => 'intern', 'acting_boss' => '1'], 4, true],
            'dos sindicalistas'          => [['role' => 'union'], ['role' => 'union'], 4, true],
            'no llega a eliminarlo'      => [['role' => 'union'], ['role' => 'union'], 3, false],
            'sindicalista y jefe'        => [['role' => 'union'], ['role' => 'boss'], 4, false],
            'becario y secretario'       => [['role' => 'intern'], ['role' => 'secretary'], 4, false],
        ];
    }

    /** Termina una partida en solitario y devuelve la nómina que llega al jugador */
    private function payslip(string $winner = 'boss', int $secondsAgo = 1200, array $stats = []): array
    {
        Event::fake([GameFinalized::class]);
        $id = app(SoloGameService::class)->start($this->user, 5)['room_id'];
        $this->giveRole($id, $this->me, 'boss');
        Redis::hset("room:{$id}:state", 'started_at', now('UTC')->timestamp - $secondsAgo);
        if ($stats) Redis::hmset("room:{$id}:player:{$this->me}:stats", $stats);

        app(GameFinalizationService::class)->finalizeVictory($id, $winner);

        $sent = null;
        Event::assertDispatchedTimes(GameFinalized::class, 1);
        Event::assertDispatched(GameFinalized::class, function ($event) use (&$sent) {
            $sent = $event->broadcastWith();

            return $event->userId === $this->user->id;
        });
        $this->assertSame($sent['coin_summary']['balance'], $this->user->fresh()->coins);

        return $sent['coin_summary'];
    }

    private function sum(array $breakdown): int
    {
        return $breakdown['finish'] + $breakdown['win'] + $breakdown['mvp'] + $breakdown['first_match']
            + $breakdown['eliminations']['coins'] + $breakdown['achievements']['coins'] + $breakdown['ranks']['coins'];
    }

    public function test_la_nomina_cuadra_con_el_saldo_y_los_extras_se_cobran_una_vez(): void
    {
        $first = $this->payslip(stats: ['eliminations' => 2, 'damage_dealt' => 9]);
        $new   = $this->user->achievements()->count();

        $this->assertGreaterThan(0, $new);
        $this->assertSame([12, 12, 6, 3, 100], [$first['breakdown']['finish'], $first['breakdown']['win'], $first['breakdown']['eliminations']['coins'], $first['breakdown']['mvp'], $first['breakdown']['first_match']]);
        $this->assertSame(['count' => $new, 'coins' => 40 * $new], $first['breakdown']['achievements']);
        $this->assertSame($first['total_earned'], $this->sum($first['breakdown']));
        $this->assertSame($first['total_earned'], $first['balance']);

        // La segunda, con más tiempo para que los logros de antes queden fuera de ella
        $this->travel(2)->hours();
        $second = $this->payslip(stats: ['eliminations' => 2, 'damage_dealt' => 9]);
        $this->assertSame(0, $second['breakdown']['first_match']);
        $this->assertSame(0, $second['breakdown']['ranks']['coins']);
        $this->assertSame(($this->user->achievements()->count() - $new) * 40, $second['breakdown']['achievements']['coins']);
        $this->assertSame($first['balance'] + $second['total_earned'], $second['balance']);
    }

    public function test_un_logro_conseguido_a_mitad_de_partida_sale_en_su_nomina(): void
    {
        $this->travel(-10)->minutes();
        app(AchievementService::class)->evaluateMidGameAchievements($this->user->id, ['luck_streak' => 3]);
        $this->travelBack();
        $this->assertSame(40, $this->user->fresh()->coins);

        $pay = $this->payslip();
        $this->assertSame($this->user->achievements()->count(), $pay['breakdown']['achievements']['count']);
        $this->assertSame($pay['total_earned'], $pay['balance']);
    }

    public function test_cada_rango_se_paga_una_vez_aunque_se_reinicie_la_experiencia(): void
    {
        // A un punto del nivel 11: también cobra el 6, que no tenía apuntado
        $xp = ExperienceService::totalXpForLevel(11) - 1;
        $this->user->forceFill(['total_xp' => $xp])->save();
        $this->assertSame(['levels' => [6, 11], 'coins' => 300], $this->payslip()['breakdown']['ranks']);

        app(UserService::class)->updateUser($this->user->id, ['resetXp' => true]);
        $this->user->fresh()->forceFill(['total_xp' => $xp])->save();
        $this->assertSame(['levels' => [], 'coins' => 0], $this->payslip()['breakdown']['ranks']);
    }

    public function test_los_invitados_no_cobran(): void
    {
        $this->user->forceFill(['is_guest' => true])->save();
        $id = app(SoloGameService::class)->start($this->user, 5)['room_id'];
        app(GameFinalizationService::class)->finalizeVictory($id, 'boss');

        $this->assertSame(0, $this->user->fresh()->coins);
        $this->assertSame(0, DB::table('coin_payments')->count());
    }

    public function test_lo_conseguido_antes_de_las_monedas_no_se_paga(): void
    {
        $migration = require database_path('migrations/2026_12_29_110000_create_economy_tables.php');
        $migration->down();
        $this->user->forceFill(['total_xp' => ExperienceService::totalXpForLevel(12)])->save();
        $this->user->achievements()->attach('ach_win_boss', ['unlocked_at' => now()]);
        $new = $this->person('nueva');
        $migration->up();

        $this->assertEqualsCanonicalizing(['ach_win_boss', 'first_match', 'rank_6', 'rank_11'], DB::table('coin_payments')->where('user_id', $this->user->id)->pluck('concept')->all());
        $this->assertSame(0, DB::table('coin_payments')->where('user_id', $new->id)->count());

        $pay = $this->payslip();
        $this->assertSame([0, 0], [$pay['breakdown']['first_match'], $pay['breakdown']['ranks']['coins']]);
        $this->assertSame(($this->user->achievements()->count() - 1) * 40, $pay['breakdown']['achievements']['coins']);
    }

    private function buy(string $piece, string $value)
    {
        return $this->actingAs($this->user->fresh())->postJson('/api/v1/me/purchases', compact('piece', 'value'));
    }

    public function test_comprar_descuenta_el_precio_y_deja_llevar_la_pieza(): void
    {
        $look = [...$this->user->look, 'outfit' => 'batin'];
        $wear = fn() => $this->actingAs($this->user->fresh())->putJson("/api/v1/users/{$this->user->id}/look", ['look' => $look]);

        $this->user->forceFill(['coins' => 1199])->save();
        $this->buy('outfit', 'batin')->assertConflict()->assertJsonPath('type', 'NOT_ENOUGH_COINS');
        $this->assertSame(1199, $this->user->fresh()->coins);
        $this->assertSame(0, DB::table('purchased_pieces')->count());
        $wear()->assertForbidden();

        $this->user->forceFill(['coins' => 2500])->save();
        $this->buy('outfit', 'batin')->assertCreated()->assertExactJson(['coins' => 1300, 'unlocked' => ['outfit.batin'], 'newAchievements' => []]);
        $wear()->assertOk();

        // Dos veces no
        $this->buy('outfit', 'batin')->assertConflict()->assertJsonPath('type', 'ALREADY_BOUGHT');
        $this->assertSame(1300, $this->user->fresh()->coins);
    }

    public function test_solo_se_vende_lo_de_la_tienda_y_solo_a_las_cuentas(): void
    {
        $this->user->forceFill(['coins' => 9000])->save();
        $this->buy('hat', 'corona')->assertNotFound();
        $this->buy('outfit', 'camisa')->assertNotFound();
        $this->buy('nada', 'batin')->assertNotFound();

        $this->user->forceFill(['is_guest' => true])->save();
        $this->buy('outfit', 'polo')->assertForbidden();
        $this->assertSame(9000, $this->user->fresh()->coins);
    }

    public function test_la_tienda_entera_cuesta_lo_acordado(): void
    {
        $this->assertSame(16, array_sum(array_map('count', CharacterLook::COINS)));
        $this->assertSame(8500, array_sum(array_map('array_sum', CharacterLook::COINS)));
    }

    public function test_vaciar_la_tienda_da_su_logro_y_el_traje_de_billetes(): void
    {
        $this->user->forceFill(['coins' => 8500])->save();
        $pieces = CharacterLook::forSale();
        $last   = explode('.', array_pop($pieces));

        foreach ($pieces as $piece) {
            $this->buy(...explode('.', $piece))->assertCreated()->assertJsonPath('newAchievements', []);
        }
        $this->assertNotContains('outfit.billetes', CharacterLook::unlockedBy($this->user->fresh()));

        // Lo que paga el logro ya va en la misma respuesta
        $response = $this->buy(...$last)->assertCreated()->assertJsonPath('newAchievements', ['ach_whole_shop'])->assertJsonPath('coins', CoinService::ACHIEVEMENT);
        $this->assertContains('outfit.billetes', $response->json('unlocked'));
        $this->assertSame(CoinService::ACHIEVEMENT, $this->user->fresh()->coins);
    }

    public function test_el_saldo_solo_lo_ve_su_dueno_y_se_borra_con_la_cuenta(): void
    {
        $this->migrate('2026_12_22_100200_create_admin_actions_table', '2026_12_22_100400_create_player_reports_table');
        $this->user->forceFill(['coins' => 500])->save();
        $this->buy('glasses', 'ojos')->assertCreated();

        $this->getJson('/api/v1/me')->assertOk()->assertJsonPath('user.coins', $this->user->fresh()->coins);
        $this->actingAs($this->person('otra'))->getJson("/api/v1/users/{$this->user->id}")->assertOk()->assertJsonMissingPath('data.coins')->assertJsonMissingPath('coins');

        app(AccountAnonymizer::class)->archive($this->user->fresh());
        $this->assertSame([0, 0], [DB::table('purchased_pieces')->count(), DB::table('coin_payments')->where('user_id', $this->user->id)->count()]);
        $this->assertSame(0, (int) DB::table('users')->where('id', $this->user->id)->value('coins'));
    }
}
