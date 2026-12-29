<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AchievementSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/** Lo básico de una cuenta: crearla, entrar, borrarla y no poder tocar la de otro */
class AccountTest extends TestCase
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
            '2026_12_23_100000_add_look_to_users_table',
            '2026_12_24_140000_add_session_version_to_users_table',
            '2026_12_29_110000_create_economy_tables',
        ] as $file) {
            $this->artisan('migrate', ['--path' => "database/migrations/{$file}.php"])->assertSuccessful();
        }

        // Entrar en la web en días de fiesta da un logro
        $this->seed(AchievementSeeder::class);

        // Como si la petición llegara desde la web: así hay sesión
        config(['sanctum.stateful' => ['localhost']]);
        $this->withHeader('Origin', 'http://localhost');
    }

    private function user(string $name, array $extra = []): User
    {
        $user = User::create(['username' => $name, 'email' => "{$name}@correo.test", 'password' => 'secreta123', 'is_guest' => false]);
        $user->forceFill($extra)->save();

        return $user->fresh();
    }

    public function test_registrarse_crea_una_cuenta_normal_con_la_contrasena_cifrada(): void
    {
        $this->postJson('/api/v1/register', [
            'username' => 'marta', 'email' => 'marta@correo.test', 'password' => 'secreta123', 'password_confirmation' => 'secreta123', 'role' => 'admin', 'total_xp' => 9999,
        ])->assertCreated()->assertJsonMissingPath('user.password');

        $marta = User::where('username', 'marta')->firstOrFail();
        $this->assertTrue(Hash::check('secreta123', $marta->password));
        $this->assertNotSame('admin', $marta->role);
        $this->assertSame(0, (int) $marta->total_xp);
    }

    public function test_no_se_repiten_nombre_ni_correo_y_la_contrasena_corta_no_vale(): void
    {
        $this->user('marta');

        $this->postJson('/api/v1/register', ['username' => 'marta', 'email' => 'marta@correo.test', 'password' => 'corta'])
            ->assertJsonValidationErrors(['username', 'email', 'password']);
        $this->assertSame(1, User::count());
    }

    public function test_se_entra_solo_con_la_contrasena_buena(): void
    {
        $marta = $this->user('marta');

        $wrong = $this->postJson('/api/v1/login', ['email' => 'marta@correo.test', 'password' => 'otra-clave']);
        $nobody = $this->postJson('/api/v1/login', ['email' => 'nadie@correo.test', 'password' => 'otra-clave']);
        $this->assertGuest('web');
        // La respuesta no dice si el correo tiene cuenta
        $this->assertGreaterThanOrEqual(400, $wrong->status());
        $this->assertSame([$wrong->status(), $wrong->json('message')], [$nobody->status(), $nobody->json('message')]);

        $this->postJson('/api/v1/login', ['email' => 'marta@correo.test', 'password' => 'secreta123'])->assertOk()->assertJsonPath('user.id', $marta->id);
        $this->assertAuthenticatedAs($marta, 'web');
    }

    public function test_una_cuenta_suspendida_no_entra(): void
    {
        $this->user('marta', ['suspended_at' => now()]);

        $status = $this->postJson('/api/v1/login', ['email' => 'marta@correo.test', 'password' => 'secreta123'])->status();
        $this->assertGreaterThanOrEqual(400, $status);
        $this->assertGuest('web');
    }

    public function test_demasiados_intentos_de_entrar_se_frenan(): void
    {
        foreach (range(1, 10) as $_) {
            $this->postJson('/api/v1/login', ['email' => 'marta@correo.test', 'password' => 'mala-clave']);
        }

        $this->postJson('/api/v1/login', ['email' => 'marta@correo.test', 'password' => 'mala-clave'])->assertTooManyRequests();
    }

    public function test_nadie_cambia_ni_borra_la_cuenta_de_otro(): void
    {
        $marta = $this->user('marta');
        $luis = $this->user('luis');
        $url = "/api/v1/users/{$marta->id}";

        $this->putJson($url, ['username' => 'robada'])->assertUnauthorized();
        $this->deleteJson($url)->assertUnauthorized();
        $this->actingAs($luis)->putJson($url, ['username' => 'robada'])->assertForbidden();
        $this->actingAs($luis)->deleteJson($url)->assertForbidden();
        $this->assertSame('marta', $marta->fresh()->username);
    }

    public function test_el_perfil_de_otro_no_ensena_su_correo_ni_sus_cuentas_enlazadas(): void
    {
        $marta = $this->user('marta');
        $body = $this->actingAs($this->user('luis'))->getJson("/api/v1/users/{$marta->id}")->assertOk()->getContent();

        $this->assertStringNotContainsString('marta@correo.test', $body);
        $this->assertStringNotContainsString('provider', $body);
    }

    public function test_la_administracion_esta_cerrada_a_los_demas(): void
    {
        $luis = $this->user('luis');

        foreach (['admin/overview', 'admin/moderation', 'admin/actions', 'admin/export/users', 'analytics'] as $path) {
            $this->actingAs($luis)->getJson("/api/v1/{$path}")->assertForbidden();
        }
        $this->actingAs($luis)->postJson("/api/v1/users/{$luis->id}/temp-password")->assertForbidden();
        $this->assertSame(0, DB::table('users')->where('role', 'admin')->count());
    }

    public function test_las_solicitudes_de_amistad_van_por_jugador(): void
    {
        [$marta, $luis, $ana] = [$this->user('marta'), $this->user('luis'), $this->user('ana')];

        $this->actingAs($luis)->postJson("/api/v1/friends/{$marta->id}/request")->assertSuccessful();
        $this->actingAs($ana)->postJson("/api/v1/friends/{$marta->id}/request")->assertSuccessful();
        $this->actingAs($marta)->getJson('/api/v1/friends/pending')->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('data.0.user.id', $luis->id);

        // Quien la envía no puede aceptarla
        $this->actingAs($luis)->postJson("/api/v1/friends/{$marta->id}/accept")->assertNotFound();

        $this->actingAs($marta)->postJson("/api/v1/friends/{$luis->id}/reject")->assertSuccessful();
        $this->actingAs($ana)->postJson("/api/v1/friends/{$marta->id}/cancel")->assertSuccessful();
        $this->actingAs($marta)->getJson('/api/v1/friends/pending')->assertJsonCount(0, 'data');
    }

    public function test_lo_que_no_existe_se_explica_en_espanol(): void
    {
        $this->withHeader('Accept-Language', 'es')->actingAs($this->user('marta'))->postJson('/api/v1/friends/9999/accept')
            ->assertNotFound()->assertJsonPath('message', 'No lo hemos encontrado. Puede que ya no exista.');
    }
}
