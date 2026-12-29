<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\Admin\UserService;
use App\Services\Game\Engine\AchievementService;
use App\Services\Game\Engine\AchievementTracker;
use App\Services\Game\Engine\ExperienceService;
use App\Support\CharacterLook;
use App\Support\Festivity;
use Database\Seeders\AchievementSeeder;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Schema;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** Piezas del personaje que se desbloquean con logros, y los logros que se consiguen fuera de la partida */
class CosmeticsTest extends TestCase
{
    /** Las migraciones de partidas usan SQL propio de MySQL: aquí basta con las columnas que se leen */
    protected function setUp(): void
    {
        parent::setUp();

        foreach (['0001_01_01_000000_create_users_table', '2026_05_07_014815_create_achievements_tables', '2026_05_18_011329_friendships', '2026_12_22_100000_add_moderation_fields_to_users_table', '2026_12_23_100000_add_look_to_users_table', '2026_12_29_110000_create_economy_tables'] as $file) {
            $this->artisan('migrate', ['--path' => "database/migrations/{$file}.php"])->assertSuccessful();
        }

        Schema::create('games', function (Blueprint $table) {
            $table->id();
            $table->string('winner_role')->nullable();
            $table->timestamps();
        });
        Schema::create('game_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_id');
            $table->foreignId('user_id')->nullable();
            $table->boolean('is_guest')->default(false);
            $table->boolean('has_won')->default(false);
            $table->string('role')->nullable();
            foreach (['display_name', 'is_dead', 'damage_dealt', 'damage_received', 'healing_done', 'cards_played', 'passives_played', 'eliminations', 'dodged_attacks', 'cards_stolen'] as $column) {
                $table->string($column)->nullable();
            }
            $table->timestamps();
        });
        Schema::create('user_discovered_cards', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id');
            $table->integer('card_id');
            $table->timestamp('discovered_at')->nullable();
        });
        Schema::create('game_card_usage', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id');
            $table->integer('card_id');
            $table->integer('times_played');
        });

        $this->seed(AchievementSeeder::class);
        Redis::shouldReceive('get')->andReturn(null);
    }

    private function user(string $name = 'marta', bool $guest = false): User
    {
        return User::create(['username' => $name, 'email' => "{$name}@example.com", 'password' => 'secreta123', 'is_guest' => $guest]);
    }

    private function look(array $changes = []): array
    {
        return [...array_map(fn($options) => $options[0], CharacterLook::PIECES), ...$changes];
    }

    private function wear(User $user, array $changes)
    {
        return $this->actingAs($user)->putJson("/api/v1/users/{$user->id}/look", ['look' => $this->look($changes)]);
    }

    private function unlock(User $user, string ...$ids): void
    {
        foreach ($ids as $id) $user->achievements()->attach($id, ['unlocked_at' => now()]);
    }

    private function play(User $user, string $winner, string $role, bool $won): void
    {
        $game = DB::table('games')->insertGetId(['winner_role' => $winner]);
        DB::table('game_user')->insert(['game_id' => $game, 'user_id' => $user->id, 'role' => $role, 'has_won' => $won]);
    }

    public function test_cada_pieza_especial_existe_y_su_logro_tambien(): void
    {
        foreach (CharacterLook::LOCKED as $piece => $options) {
            foreach ($options as $value => $requirement) {
                $this->assertContains($value, CharacterLook::PIECES[$piece]);
                if (!in_array($requirement, ['win', 'platinum'], true)) $this->assertDatabaseHas('achievements', ['id' => $requirement]);
            }
        }
    }

    /** Lo que abre un requisito. El platino lo abre todo menos la corona, que pide una victoria */
    private function opens(string $requirement): array
    {
        $open = [];
        foreach (CharacterLook::LOCKED as $piece => $options) {
            foreach ($options as $value => $needed) {
                if ($requirement === $needed || ($requirement === 'platinum' && $needed !== 'win')) $open[] = "{$piece}.{$value}";
            }
        }

        return $open;
    }

    public function test_cada_logro_abre_su_pieza_y_solo_la_suya(): void
    {
        foreach (CharacterLook::LOCKED as $piece => $options) {
            foreach ($options as $value => $requirement) {
                $user = $this->user("u{$piece}{$value}");
                $this->wear($user, [$piece => $value])->assertForbidden();
                $this->assertNull($user->fresh()->getRawOriginal('look'));

                match ($requirement) {
                    'win'      => $this->play($user, 'union', 'union', true),
                    'platinum' => $this->unlock($user, ...config('game.achievements.all')),
                    default    => $this->unlock($user, $requirement),
                };

                $this->wear($user, [$piece => $value])->assertOk()->assertJsonPath("look.{$piece}", $value);
                $this->getJson('/api/v1/me/pieces')->assertOk()->assertExactJson(['unlocked' => $this->opens($requirement), 'coins' => 0]);
            }
        }
    }

    public function test_el_platino_pide_todos_los_logros_publicados_y_ninguno_retirado(): void
    {
        $all  = config('game.achievements.all');
        $user = $this->user();
        DB::table('achievements')->insert(['id' => 'ach_own_stapler']);

        // Con uno retirado en lugar del que falta, no basta
        $this->unlock($user, 'ach_own_stapler', ...array_slice($all, 1));
        $this->wear($user, ['head' => 'chad'])->assertForbidden();

        // Si el que falta está sin publicar, no se exige
        config(['game.achievements.pending' => [$all[0]]]);
        $this->wear($user, ['head' => 'chad'])->assertOk();

        // Si después se publica, quien ya la llevaba la conserva y puede cambiar lo demás
        config(['game.achievements.pending' => []]);
        $this->wear($user->fresh(), ['head' => 'chad', 'outfit' => 'camisa'])->assertOk();
        $this->wear($user->fresh(), ['head' => 'cuadrada'])->assertOk();
        $this->wear($user->fresh(), ['head' => 'chad'])->assertForbidden();
    }

    public function test_los_logros_son_los_mismos_que_en_el_frontend(): void
    {
        $file = base_path('../frontend/src/data/app/achievements.ts');
        if (!is_file($file)) $this->markTestSkipped('El frontend no está junto al backend.');

        preg_match_all('/id: "(ach_\w+)"/', file_get_contents($file), $found);
        $this->assertEqualsCanonicalizing($found[1], config('game.achievements.all'));
    }

    /** Marcas del Secretario (jugador 2) después de que el jugador 1 le dé un golpe */
    private function marksAfterHit(array $attacker, array $target, int $stress, ?array &$attackerMarks = null): array
    {
        $data = ['room:ABC123:player:1:info' => $attacker, 'room:ABC123:player:2:info' => $target];
        Redis::shouldReceive('hgetall')->andReturnUsing(function ($key) use (&$data) { return $data[$key] ?? []; });
        Redis::shouldReceive('hget')->andReturnUsing(function ($key, $field) use (&$data) { return $data[$key][$field] ?? null; });
        Redis::shouldReceive('hset', 'hsetnx')->andReturnUsing(function ($key, $field, $value) use (&$data) { $data[$key][$field] = $value; });

        app(AchievementTracker::class)->damageDealt('ABC123', 1, 2, $stress, 4, false);

        $attackerMarks = $data['room:ABC123:player:1:stats'] ?? [];

        return $data['room:ABC123:player:2:stats'] ?? [];
    }

    #[DataProvider('hits')]
    public function test_asi_me_lo_pagas_pide_que_el_jefe_elimine_al_secretario(array $attacker, array $target, int $stress, bool $expected): void
    {
        $user  = $this->user();
        $marks = $this->marksAfterHit($attacker, $target, $stress);

        // Vale aunque se pierda
        $player = ['player_id' => $user->id, 'user_id' => $user->id, 'is_guest' => false, 'has_won' => false, 'role' => $target['role'], 'is_dead' => $stress >= 4, 'feats' => $marks];
        $ids    = array_column(app(AchievementService::class)->evaluateEndGameAchievements([$player], 4), 'achievementId');

        $this->assertSame($expected ? ['ach_fired_by_boss'] : [], $ids);
    }

    public static function hits(): array
    {
        return [
            'el jefe'                      => [['role' => 'boss'], ['role' => 'secretary'], 4, true],
            'el jefe interino'             => [['role' => 'intern', 'acting_boss' => '1'], ['role' => 'secretary', 'acting_boss' => '0'], 4, true],
            'un golpe que no elimina'      => [['role' => 'boss'], ['role' => 'secretary'], 3, false],
            'lo elimina un sindicalista'   => [['role' => 'union'], ['role' => 'secretary'], 4, false],
            'la victima es la becaria'     => [['role' => 'boss'], ['role' => 'intern'], 4, false],
            'el secretario ya era el jefe' => [['role' => 'union'], ['role' => 'secretary', 'acting_boss' => '1'], 4, false],
        ];
    }

    #[DataProvider('soldWorld')]
    public function test_el_hombre_que_vendio_al_mundo_pide_ganar_como_jefe_sin_su_secretario(array $attacker, array $target, int $stress, bool $won, bool $abandoned, bool $expected): void
    {
        $user = $this->user();
        $this->marksAfterHit($attacker, $target, $stress, $marks);

        $player = ['player_id' => $user->id, 'user_id' => $user->id, 'is_guest' => false, 'has_won' => $won, 'by_abandonment' => $abandoned, 'role' => $attacker['role'], 'acting_boss' => ($attacker['acting_boss'] ?? '0') === '1', 'is_dead' => false, 'eliminations' => 1, 'feats' => $marks];
        $ids    = array_column(app(AchievementService::class)->evaluateEndGameAchievements([$player], 4), 'achievementId');

        $this->assertSame($expected, in_array('ach_sold_world', $ids, true));
        $this->wear($user, ['glasses' => 'parche'])->assertStatus($expected ? 200 : 403);
    }

    public static function soldWorld(): array
    {
        $boss = ['role' => 'boss'];
        $secretary = ['role' => 'secretary'];

        return [
            'el jefe gana sin su secretario' => [$boss, $secretary, 4, true, false, true],
            'el jefe pierde'                 => [$boss, $secretary, 4, false, false, false],
            'gana por abandono'              => [$boss, $secretary, 4, true, true, false],
            'el golpe no lo elimina'         => [$boss, $secretary, 3, true, false, false],
            'elimina a la becaria'           => [$boss, ['role' => 'intern'], 4, true, false, false],
            'es jefe interino'               => [['role' => 'intern', 'acting_boss' => '1'], $secretary, 4, true, false, false],
        ];
    }

    public function test_perder_no_da_la_corona(): void
    {
        $user = $this->user();
        $this->play($user, 'boss', 'intern', false);

        $this->wear($user, ['hat' => 'corona'])->assertForbidden();
        $this->wear($user, ['hat' => 'gorra'])->assertOk();
    }

    public function test_cada_marco_se_abre_al_llegar_a_su_nivel(): void
    {
        foreach (CharacterLook::BY_LEVEL as $piece => $options) {
            foreach ($options as $value => $level) {
                $this->assertContains($value, CharacterLook::PIECES[$piece]);
                $user = $this->user("n{$value}");
                $xp   = ExperienceService::totalXpForLevel($level);

                $user->forceFill(['total_xp' => $xp - 1])->save();
                $this->wear($user, [$piece => $value])->assertForbidden();

                $user->forceFill(['total_xp' => $xp])->save();
                $this->wear($user, [$piece => $value])->assertOk()->assertJsonPath("look.{$piece}", $value);
                $open = array_map(fn($v) => "{$piece}.{$v}", array_keys(array_filter($options, fn($l) => $l <= $level)));
                $this->getJson('/api/v1/me/pieces')->assertExactJson(['unlocked' => $open, 'coins' => 0]);
                $this->assertSame(0, CharacterLook::countSpecial($user->fresh()->look));
            }
        }
    }

    public function test_al_poner_la_experiencia_a_cero_se_pierde_el_marco(): void
    {
        $user = $this->user();
        $user->forceFill(['total_xp' => ExperienceService::totalXpForLevel(50)])->save();
        $this->wear($user, ['frame' => 'oleo', 'hair' => 'coleta'])->assertOk();

        app(UserService::class)->updateUser($user->id, ['resetXp' => true]);

        $this->assertSame(0, (int) $user->fresh()->total_xp);
        $this->assertEquals($this->look(['hair' => 'coleta']), $user->fresh()->look);
    }

    public function test_las_piezas_de_monedas_no_se_abren_con_logros_ni_niveles(): void
    {
        $user = $this->user();
        $user->forceFill(['total_xp' => ExperienceService::totalXpForLevel(50)])->save();
        $this->unlock($user, ...config('game.achievements.all'));

        foreach (CharacterLook::COINS as $piece => $values) {
            foreach (array_keys($values) as $value) {
                $this->assertContains($value, CharacterLook::PIECES[$piece]);
                $this->wear($user, [$piece => $value])->assertForbidden();
            }
        }
    }

    public function test_quien_llevaba_un_traje_de_nivel_vuelve_al_basico(): void
    {
        // Como se guardaban antes: sin marco ni fondo
        $old = fn(string $outfit) => json_encode(array_diff_key($this->look(['outfit' => $outfit, 'hair' => 'coleta']), ['frame' => 1, 'backdrop' => 1]));
        $wearer = $this->user('marta');
        $other  = $this->user('dani');
        DB::table('users')->where('id', $wearer->id)->update(['look' => $old('batin')]);
        DB::table('users')->where('id', $other->id)->update(['look' => $old('camisa')]);

        $this->artisan('migrate', ['--path' => 'database/migrations/2026_12_29_100000_level_outfits_to_coins.php'])->assertSuccessful();

        $this->assertSame(['traje', 'coleta'], [$wearer->fresh()->look['outfit'], $wearer->fresh()->look['hair']]);
        $this->assertSame('camisa', $other->fresh()->look['outfit']);
        $this->wear($wearer->fresh(), ['hair' => 'afro'])->assertOk()->assertJsonPath('look.frame', 'base');
    }

    public function test_los_invitados_no_tienen_piezas_especiales(): void
    {
        $guest = $this->user('invitado', true);
        $this->play($guest, 'boss', 'boss', true);

        $this->wear($guest, ['hat' => 'corona'])->assertForbidden();
        $this->getJson('/api/v1/me/pieces')->assertExactJson(['unlocked' => [], 'coins' => 0]);
    }

    public function test_a_nadie_le_toca_una_pieza_especial_por_defecto(): void
    {
        foreach (range(1, 2000) as $id) {
            $look = CharacterLook::forId($id);
            foreach (CharacterLook::LOCKED as $piece => $options) {
                $this->assertArrayNotHasKey($look[$piece], $options, "id {$id}");
            }
            foreach (CharacterLook::COINS as $piece => $values) $this->assertArrayNotHasKey($look[$piece], $values, "id {$id}");
            $this->assertSame('base', $look['frame'], "id {$id}");
        }
    }

    public function test_al_quitar_un_logro_se_pierde_solo_su_pieza(): void
    {
        $user = $this->user();
        $this->unlock($user, 'ach_triple_kill', 'ach_last_unionist');
        $this->wear($user, ['glasses' => 'bigshot', 'hat' => 'sheriff', 'hair' => 'coleta'])->assertOk();

        app(UserService::class)->updateUser($user->id, ['activeAchievements' => ['ach_last_unionist']]);

        $this->assertEquals($this->look(['hat' => 'sheriff', 'hair' => 'coleta']), $user->fresh()->look);
    }

    public function test_el_cumpleanos_se_consigue_una_vez_y_solo_el_19_de_febrero(): void
    {
        $user = $this->user();
        $me = fn() => $this->actingAs($user)->getJson('/api/v1/me')->assertOk()->json('newAchievements');

        // En UTC todavía es día 18, pero en España ya es el cumpleaños
        Carbon::setTestNow(Carbon::parse('2027-02-18 22:30', 'UTC'));
        $this->assertSame([], $me());
        Carbon::setTestNow(Carbon::parse('2027-02-18 23:30', 'UTC'));
        $this->assertSame(['ach_company_birthday'], $me());
        $this->assertSame([], $me());

        $this->wear($user, ['hat' => 'fiesta'])->assertOk();

        $guest = $this->user('invitado', true);
        $this->actingAs($guest)->getJson('/api/v1/me')->assertOk()->assertJsonPath('newAchievements', []);
        $this->assertSame(0, $guest->achievements()->count());
    }

    public static function festivities(): array
    {
        // Primer y último día, el logro y la pieza que desbloquea
        return [
            'Año Nuevo Chino' => ['2027-02-01', '2027-02-11', 'ach_lunar_new_year', ['outfit' => 'tang']],
            'San Patricio'    => ['2027-03-08', '2027-03-17', 'ach_st_patrick', ['hat' => 'duende']],
            'Pascua'          => ['2027-03-23', '2027-04-02', 'ach_easter', ['hat' => 'conejo']],
            'Halloween'       => ['2027-10-26', '2027-11-04', 'ach_halloween', ['glasses' => 'espectro']],
            'Navidad'         => ['2027-12-22', '2027-12-31', 'ach_christmas', ['outfit' => 'navidad']],
        ];
    }

    #[DataProvider('festivities')]
    public function test_entrar_en_una_fiesta_da_su_logro_y_su_pieza(string $first, string $last, string $id, array $piece): void
    {
        $me = function (User $user, Carbon $at) {
            Carbon::setTestNow($at);

            return $this->actingAs($user->fresh())->getJson('/api/v1/me')->assertOk()->json('newAchievements');
        };
        $from = Carbon::parse($first, 'Europe/Madrid');
        $to   = Carbon::parse($last, 'Europe/Madrid')->endOfDay();
        $user = $this->user();

        // Un minuto antes de empezar y uno después de acabar, en hora de Madrid, no se consigue
        $this->assertSame([], $me($user, $from->copy()->subMinute()));
        $this->assertSame([], $me($user, $to->copy()->addMinute()));
        $this->wear($user, $piece)->assertForbidden();

        $this->assertSame([$id], $me($user, $from));
        $this->assertSame([], $me($user, $to));
        $this->wear($user, $piece)->assertOk();
        $this->assertSame([$id], $me($this->user('dani'), $to));

        // La pieza se puede seguir llevando el resto del año, y el logro no se repite al siguiente
        Carbon::setTestNow('2028-06-15 12:00');
        $this->wear($user, $piece)->assertOk();
        $this->assertSame([], $me($user, $from->copy()->addYear()));

        $guest = $this->user('invitado', true);
        $this->assertSame([], $me($guest, $from));
        $this->assertSame(0, $guest->achievements()->count());
    }

    public function test_la_pascua_cae_en_su_domingo(): void
    {
        foreach (['2026-04-05', '2027-03-28', '2028-04-16', '2029-04-01', '2030-04-21', '2038-04-25'] as $sunday) {
            $this->assertSame(Festivity::EASTER, Festivity::on(Carbon::parse($sunday)->addDays(5)));
            $this->assertSame('', Festivity::on(Carbon::parse($sunday)->addDays(6)));
        }
    }

    public function test_los_logros_de_fiesta_cuentan_para_el_platino(): void
    {
        $user = $this->user();
        $festive = array_column(self::festivities(), 2);
        $this->unlock($user, ...array_diff(config('game.achievements.all'), $festive));
        $this->wear($user, ['head' => 'chad'])->assertForbidden();

        $this->unlock($user, ...$festive);
        $this->wear($user, ['head' => 'chad'])->assertOk();
    }

    public function test_raton_de_biblioteca_pide_haber_descubierto_todas_las_cartas(): void
    {
        $user    = $this->user();
        $other   = $this->user('dani');
        $service = app(AchievementService::class);
        $cards   = array_column(config('game.cards.cards'), 'id');
        $find    = fn(User $who, int $card) => DB::table('user_discovered_cards')->insert(['user_id' => $who->id, 'card_id' => $card, 'discovered_at' => now()]);

        // Falta una, aunque la haya descubierto otro
        foreach (array_slice($cards, 1) as $card) $find($user, $card);
        $find($other, $cards[0]);
        $this->assertSame([], $service->evaluateProgressAchievements($user));

        // Con todas descubiertas y ninguna jugada lo recibe al abrir la galería, y solo una vez
        $find($user, $cards[0]);
        $this->actingAs($user)->getJson('/api/v1/gallery')->assertOk()
            ->assertJsonPath('newAchievements', ['ach_library_rat'])
            ->assertJsonPath('data.achievements_count', 1);
        $this->assertSame([], $service->evaluateProgressAchievements($user));
        $this->assertSame([], $service->evaluateProgressAchievements($other));
    }

    /** Logros que da una partida recién terminada */
    private function finish(User $user, array $changes = [], array $others = []): array
    {
        $player = ['player_id' => (string) $user->id, 'user_id' => $user->id, 'is_guest' => false, 'has_won' => true, 'role' => 'union', 'is_dead' => false, 'damage_received' => 1, ...$changes];

        return array_column(array_filter(
            app(AchievementService::class)->evaluateEndGameAchievements([$player, ...$others], 4),
            fn($unlock) => $unlock['playerId'] === (string) $user->id
        ), 'achievementId');
    }

    /** Guarda partidas de la más antigua a la más reciente: true ganada, false perdida, null cancelada */
    private function history(User $user, array $results): void
    {
        foreach ($results as $won) {
            $game = DB::table('games')->insertGetId(['winner_role' => $won === null ? 'canceled' : 'boss']);
            DB::table('game_user')->insert(['game_id' => $game, 'user_id' => $user->id, 'has_won' => (bool) $won]);
        }
    }

    #[DataProvider('streaks')]
    public function test_rachas_de_partidas(array $history, bool $won, array $expected): void
    {
        $user = $this->user();
        $this->history($this->user('dani'), [true, true, true]);
        $this->history($user, $history);

        $this->assertSame($expected, array_values(array_intersect($this->finish($user, ['has_won' => $won]), ['ach_win_streak', 'ach_comeback', 'ach_play_42'])));
    }

    public static function streaks(): array
    {
        return [
            'tercera victoria seguida'           => [[false, true, true], true, ['ach_win_streak']],
            'la cancelada no corta la racha'     => [[true, null, true], true, ['ach_win_streak']],
            'solo dos seguidas'                  => [[true, false, true], true, []],
            'dos en total'                       => [[true], true, []],
            'pierde la tercera'                  => [[true, true], false, []],
            'gana tras tres derrotas'            => [[true, false, false, false], true, ['ach_comeback']],
            'gana tras dos derrotas'             => [[true, false, false], true, []],
            'cuarta derrota'                     => [[false, false, false], false, []],
            'partida 42, aunque pierda'          => [array_fill(0, 41, false), false, ['ach_play_42']],
            'partida 41'                         => [array_fill(0, 40, false), false, []],
            'la cancelada no suma'               => [[...array_fill(0, 40, false), null], false, []],
        ];
    }

    #[DataProvider('untouchable')]
    public function test_los_intocables_pide_ganar_en_combate_sin_estres(array $changes, bool $expected): void
    {
        $this->assertSame($expected, in_array('ach_untouchable', $this->finish($this->user(), $changes), true));
    }

    public static function untouchable(): array
    {
        return [
            'gana sin un golpe'    => [['damage_received' => 0], true],
            'gana con un golpe'    => [['damage_received' => 1], false],
            'pierde sin un golpe'  => [['damage_received' => 0, 'has_won' => false], false],
            'gana por abandono'    => [['damage_received' => 0, 'by_abandonment' => true], false],
        ];
    }

    public function test_tu_tambien_bruto_pide_eliminar_a_un_amigo(): void
    {
        [$user, $friend, $pending, $stranger] = array_map(fn($name) => $this->user($name), ['marta', 'bruto', 'casio', 'cesar']);
        DB::table('friendships')->insert([
            ['sender_id' => $friend->id, 'receiver_id' => $user->id, 'status' => 'accepted'],
            ['sender_id' => $user->id, 'receiver_id' => $pending->id, 'status' => 'pending'],
            ['sender_id' => $friend->id, 'receiver_id' => $stranger->id, 'status' => 'accepted'],
        ]);
        $others = array_map(fn($u) => ['player_id' => (string) $u->id, 'user_id' => $u->id, 'is_guest' => false, 'has_won' => false, 'role' => 'boss', 'is_dead' => true], [$friend, $pending, $stranger]);
        $kill   = fn(User ...$victims) => in_array('ach_friend_fire', $this->finish($user, ['has_won' => false, 'feats' => array_fill_keys(array_map(fn($v) => "killed:{$v->id}", $victims), '1')], $others), true);

        $this->assertFalse($kill());
        $this->assertFalse($kill($pending, $stranger));
        $this->assertTrue($kill($stranger, $friend));
    }

    public function test_el_golpe_final_apunta_a_quien_se_ha_eliminado(): void
    {
        $this->marksAfterHit(['role' => 'union'], ['role' => 'intern'], 3, $before);
        $this->assertArrayNotHasKey('killed:2', $before);
    }

    public function test_el_golpe_que_elimina_queda_apuntado(): void
    {
        $this->marksAfterHit(['role' => 'union'], ['role' => 'intern'], 4, $after);
        $this->assertEquals(1, $after['killed:2'] ?? 0);
    }

    public function test_el_nivel_7_se_reconoce_al_entrar_y_una_sola_vez(): void
    {
        $user = $this->user();
        $me = fn() => $this->actingAs($user->fresh())->getJson('/api/v1/me')->assertOk()->json('newAchievements');
        Carbon::setTestNow('2027-05-05 12:00');

        $user->update(['total_xp' => 2144]);
        $this->assertSame([], $me());
        $user->update(['total_xp' => 2145]);
        $this->assertSame(['ach_level_7'], $me());
        $this->assertSame([], $me());
    }

    public function test_hola_don_jose_llega_al_aceptar_al_quinto_amigo(): void
    {
        $user = $this->user();
        foreach (range(1, 5) as $i) {
            $friend = $this->user("amigo{$i}");
            // Dos los pide él y tres se los piden
            [$from, $to] = $i <= 2 ? [$user, $friend] : [$friend, $user];
            DB::table('friendships')->insert(['sender_id' => $from->id, 'receiver_id' => $to->id, 'status' => 'pending']);
            $new = $this->actingAs($to)->postJson("/api/v1/friends/{$from->id}/accept")->assertOk()->json('newAchievements');
            $this->assertSame($i === 5 ? ['ach_five_friends'] : [], $new);
        }
    }

    public function test_el_diablo_viste_de_oficina_pide_tres_piezas_especiales(): void
    {
        $user = $this->user();
        $this->unlock($user, 'ach_triple_kill', 'ach_last_unionist', 'ach_open_bar');

        $this->wear($user, ['glasses' => 'bigshot', 'hat' => 'sheriff'])->assertOk()->assertJsonPath('newAchievements', []);
        $three = ['glasses' => 'bigshot', 'hat' => 'sheriff', 'outfit' => 'hawaiana'];
        $this->wear($user, $three)->assertOk()->assertJsonPath('newAchievements', ['ach_three_pieces']);
        $this->wear($user, $three)->assertOk()->assertJsonPath('newAchievements', []);
    }

    public function test_la_habitacion_secreta_da_su_logro_solo_a_las_cuentas(): void
    {
        $enter = fn(User $user) => $this->actingAs($user)->postJson('/api/v1/me/secret-room')->assertOk()->json('newAchievements');

        $this->postJson('/api/v1/me/secret-room')->assertUnauthorized();
        $user = $this->user();
        $this->assertSame(['ach_secret_room'], $enter($user));
        $this->assertSame([], $enter($user));
        $this->assertSame([], $enter($this->user('invitado', true)));
    }

    public function test_la_migracion_cambia_el_pelo_de_chad_y_respeta_la_cabeza(): void
    {
        $user  = $this->user();
        $other = $this->user('dani');
        $user->update(['look' => $this->look(['head' => 'chad', 'hair' => 'chad'])]);
        $other->update(['look' => $this->look(['hair' => 'coleta'])]);

        $this->artisan('migrate', ['--path' => 'database/migrations/2026_12_24_110000_remove_chad_hair.php'])->assertSuccessful();

        $this->assertEquals($this->look(['head' => 'chad', 'hair' => 'corto']), $user->fresh()->look);
        $this->assertSame('coleta', $other->fresh()->look['hair']);
    }

    public function test_la_migracion_cambia_los_pelos_retirados_por_los_nuevos(): void
    {
        $looks = ['ana' => 'media', 'dani' => 'mono', 'eva' => 'coleta'];
        $users = [];
        foreach ($looks as $name => $hair) {
            $users[$name] = $this->user($name);
            $users[$name]->update(['look' => $this->look(['hair' => $hair, 'outfit' => 'camisa'])]);
        }

        $this->artisan('migrate', ['--path' => 'database/migrations/2026_12_24_120000_replace_hairs.php'])->assertSuccessful();

        foreach (['ana' => 'rizos', 'dani' => 'monos', 'eva' => 'coleta'] as $name => $hair) {
            $this->assertEquals($this->look(['hair' => $hair, 'outfit' => 'camisa']), $users[$name]->fresh()->look);
        }
    }

    public function test_la_migracion_retira_el_gorro_de_fiesta_y_la_corona_sin_victorias(): void
    {
        $user = $this->user();
        $other = $this->user('dani');
        $user->update(['look' => $this->look(['hat' => 'fiesta', 'hair' => 'coleta'])]);
        $winner = $this->user('ana');
        $this->play($winner, 'boss', 'boss', true);
        $this->play($other, 'boss', 'intern', false);
        foreach ([$other, $winner] as $player) $player->update(['look' => $this->look(['hat' => 'corona'])]);

        $this->artisan('migrate', ['--path' => 'database/migrations/2026_12_24_100000_lock_party_hat.php'])->assertSuccessful();

        $this->assertEquals($this->look(['hair' => 'coleta']), $user->fresh()->look);
        $this->assertSame('nada', $other->fresh()->look['hat']);
        $this->assertSame('corona', $winner->fresh()->look['hat']);
    }
}
