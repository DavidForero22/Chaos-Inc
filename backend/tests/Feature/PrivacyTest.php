<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\Admin\GameService;
use App\Services\Auth\SocialAuthService;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Laravel\Socialite\Two\User as SocialUser;
use Tests\TestCase;

/** Datos personales: quién puede buscarlos y qué queda al borrar una cuenta */
class PrivacyTest extends TestCase
{
    /** Solo las tablas necesarias: otras migraciones usan SQL propio de MySQL */
    protected function setUp(): void
    {
        parent::setUp();

        foreach ([
            '0001_01_01_000000_create_users_table',
            '2026_02_19_210732_create_games_table',
            '2026_05_07_014750_create_cards_table',
            '2026_05_07_014815_create_achievements_tables',
            '2026_05_18_011329_friendships',
            '2026_05_22_225709_user_discovered_cards',
            '2026_12_22_100000_add_moderation_fields_to_users_table',
            '2026_12_22_100100_add_duration_to_games_table',
            '2026_12_22_100200_create_admin_actions_table',
            '2026_12_22_100400_create_player_reports_table',
            '2026_12_23_100000_add_look_to_users_table',
            '2026_12_24_140000_add_session_version_to_users_table',
            '2026_12_29_110000_create_economy_tables',
        ] as $file) {
            $this->artisan('migrate', ['--path' => "database/migrations/{$file}.php"])->assertSuccessful();
        }

        Schema::create('game_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_id');
            $table->foreignId('user_id')->nullable();
            $table->boolean('is_guest')->default(false);
            $table->string('display_name');
            $table->boolean('has_won');
            $table->string('role');
            $table->boolean('is_dead')->default(false);
            $table->integer('damage_dealt')->default(0);
            $table->timestamps();
        });
        $this->artisan('migrate', ['--path' => 'database/migrations/2026_12_28_100000_mark_games_with_bots.php'])->assertSuccessful();
    }

    private function user(string $name, array $extra = []): User
    {
        $user = User::create(['username' => $name, 'email' => "{$name}@correo.test", 'password' => 'secreta123', 'is_guest' => false]);
        $user->forceFill($extra)->save();

        return $user;
    }

    private function gameWith(?User $user, string $name, bool $guest = false): int
    {
        $game = DB::table('games')->insertGetId(['winner_role' => 'boss', 'total_rounds' => 3, 'total_eliminations' => 1, 'created_at' => now()]);

        return DB::table('game_user')->insertGetId([
            'game_id' => $game, 'user_id' => $user?->id, 'is_guest' => $guest, 'display_name' => $name,
            'has_won' => true, 'role' => 'boss', 'damage_dealt' => 7, 'created_at' => now(),
        ]);
    }

    /** Todo lo que hay en la base de datos, para comprobar que un nombre no aparece en ninguna parte */
    private function dump(): string
    {
        return collect(['users', 'game_user', 'player_reports', 'admin_actions', 'social_accounts'])
            ->map(fn($t) => DB::table($t)->get()->toJson())->implode('');
    }

    public function test_solo_la_administracion_busca_por_correo(): void
    {
        $this->user('marta');
        $curious = $this->user('curioso');
        $admin = $this->user('jefa', ['role' => 'admin']);

        $this->actingAs($curious)->getJson('/api/v1/users?search=marta@correo')->assertOk()->assertJsonCount(0, 'data');
        $this->actingAs($curious)->getJson('/api/v1/users?search=mart')->assertOk()->assertJsonCount(1, 'data');
        $this->actingAs($admin)->getJson('/api/v1/users?search=marta@correo')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_solo_la_administracion_filtra_por_rol_y_suspension(): void
    {
        $this->user('castigado', ['suspended_at' => now()]);
        $curious = $this->user('curioso');
        $admin = $this->user('jefa', ['role' => 'admin']);

        foreach (['role=admin', 'status=suspended'] as $filter) {
            $this->actingAs($curious)->getJson("/api/v1/users?{$filter}")->assertOk()->assertJsonCount(3, 'data');
            $this->actingAs($admin)->getJson("/api/v1/users?{$filter}")->assertOk()->assertJsonCount(1, 'data');
        }
    }

    public function test_borrar_la_cuenta_anonimiza_el_nombre_y_conserva_las_partidas(): void
    {
        $marta = $this->user('marta', ['last_seen_at' => now(), 'suspension_reason' => 'insultos']);
        $other = $this->user('luis');
        $marta->socialAccounts()->create(['provider_name' => 'google', 'provider_id' => 'g-1']);
        $row = $this->gameWith($marta, 'marta');
        $otherRow = $this->gameWith($other, 'luis');
        DB::table('friendships')->insert(['sender_id' => $other->id, 'receiver_id' => $marta->id, 'status' => 'accepted']);
        DB::table('achievements')->insert(['id' => 'ach_1']);
        DB::table('achievement_user')->insert([['user_id' => $marta->id, 'achievement_id' => 'ach_1'], ['user_id' => $other->id, 'achievement_id' => 'ach_1']]);
        DB::table('player_reports')->insert([
            ['reporter_id' => $marta->id, 'reporter_name' => 'marta', 'reported_user_id' => $other->id, 'reported_name' => 'luis', 'reason' => 'other'],
            ['reporter_id' => $other->id, 'reporter_name' => 'luis', 'reported_user_id' => $marta->id, 'reported_name' => 'marta', 'reason' => 'other'],
        ]);
        DB::table('admin_actions')->insert(['admin_name' => 'jefa', 'action' => 'user.rename', 'target_type' => 'user', 'target_id' => $marta->id, 'target_label' => 'marta', 'details' => json_encode(['from' => 'martita', 'to' => 'marta'])]);

        $this->actingAs($marta)->deleteJson("/api/v1/users/{$marta->id}")->assertNoContent();

        $name = "DeletedPlayer_{$marta->id}";
        $this->assertSoftDeleted('users', ['id' => $marta->id, 'username' => $name]);
        $this->assertDatabaseHas('game_user', ['id' => $row, 'user_id' => $marta->id, 'display_name' => $name, 'damage_dealt' => 7]);
        $this->assertDatabaseHas('game_user', ['id' => $otherRow, 'display_name' => 'luis']);
        $this->assertDatabaseHas('player_reports', ['reporter_name' => $name, 'reported_name' => 'luis']);
        $this->assertDatabaseCount('friendships', 0);
        $this->assertDatabaseCount('achievement_user', 1);
        $this->assertStringNotContainsString('marti', $this->dump());
        $this->assertStringNotContainsString('marta', $this->dump());
    }

    public function test_el_registro_no_apunta_el_nombre_de_la_cuenta_que_borra_un_administrador(): void
    {
        $marta = $this->user('marta');
        $admin = $this->user('jefa', ['role' => 'admin']);

        $this->actingAs($admin)->deleteJson("/api/v1/users/{$marta->id}")->assertNoContent();

        $this->assertDatabaseHas('admin_actions', ['action' => 'user.delete', 'target_label' => "DeletedPlayer_{$marta->id}"]);
        $this->assertStringNotContainsString('marta', $this->dump());
    }

    public function test_los_invitados_caducados_se_anonimizan_tambien_en_sus_partidas(): void
    {
        $old = $this->user('Ana_1234', ['is_guest' => true, 'created_at' => now()->subDays(2)]);
        $recent = $this->user('Leo_5678', ['is_guest' => true]);
        $this->gameWith($old, 'Ana_1234', true);
        $this->gameWith(null, 'Ana_1234', true); // Partida cancelada: no guarda el id
        $this->gameWith($recent, 'Leo_5678', true);

        $this->artisan('guests:purge')->assertSuccessful();

        $this->assertSoftDeleted('users', ['id' => $old->id]);
        $this->assertSame(2, DB::table('game_user')->where('display_name', "DeletedGuest_{$old->id}")->count());
        $this->assertDatabaseHas('game_user', ['display_name' => 'Leo_5678']);
        $this->assertNotSoftDeleted('users', ['id' => $recent->id]);
    }

    public function test_una_partida_que_acaba_tras_borrar_la_cuenta_no_guarda_el_nombre(): void
    {
        $marta = $this->user('marta');
        $this->actingAs($marta)->deleteJson("/api/v1/users/{$marta->id}")->assertNoContent();

        app(GameService::class)->createCanceledGame([
            ['user_id' => $marta->id, 'is_guest' => false, 'display_name' => 'marta', 'role' => 'boss', 'is_dead' => false],
            ['user_id' => null, 'is_guest' => true, 'display_name' => 'Leo_5678', 'role' => 'intern', 'is_dead' => false],
        ], 2);

        $this->assertSame(["DeletedPlayer_{$marta->id}", 'Leo_5678'], DB::table('game_user')->orderBy('id')->pluck('display_name')->all());
    }

    public function test_cambiar_una_contrasena_no_la_escribe_en_el_log(): void
    {
        Log::spy();
        $marta = $this->user('marta');
        $admin = $this->user('jefa', ['role' => 'admin']);

        $this->actingAs($admin)->putJson("/api/v1/users/{$marta->id}", ['password' => 'nueva-clave-1'])->assertOk();

        Log::shouldNotHaveReceived('info');
    }

    public function test_entrar_con_google_no_publica_el_nombre_real(): void
    {
        $google = (new SocialUser)->setRaw(['email_verified' => true])
            ->map(['id' => 'g-9', 'name' => 'Marta García', 'nickname' => 'martag', 'email' => 'mg@correo.test']);

        $user = app(SocialAuthService::class)->findOrCreateUser($google, 'google');

        $this->assertMatchesRegularExpression('/^Empleado_\d{6}$/', $user->username);
    }
}
