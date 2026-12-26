<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/** Sesiones, cuenta propia y administrador inicial */
class SecurityTest extends TestCase
{
    private User $user;

    /** Solo las tablas necesarias: otras migraciones usan SQL propio de MySQL */
    protected function setUp(): void
    {
        parent::setUp();

        foreach ([
            '0001_01_01_000000_create_users_table',
            '2026_05_07_014750_create_cards_table',
            '2026_05_07_014815_create_achievements_tables',
            '2026_12_22_100000_add_moderation_fields_to_users_table',
            '2026_12_23_100000_add_look_to_users_table',
            '2026_12_24_140000_add_session_version_to_users_table',
        ] as $file) {
            $this->artisan('migrate', ['--path' => "database/migrations/{$file}.php"])->assertSuccessful();
        }

        $this->user = User::create(['username' => 'marta', 'email' => 'marta@correo.test', 'password' => 'secreta123', 'is_guest' => false])->fresh();
    }

    public function test_cambiar_el_correo_exige_la_contrasena_actual(): void
    {
        $url = "/api/v1/users/{$this->user->id}";

        $this->actingAs($this->user)->putJson($url, ['email' => 'nuevo@correo.test'])->assertJsonValidationErrors('current_password');
        $this->actingAs($this->user)->putJson($url, ['email' => 'nuevo@correo.test', 'current_password' => 'otra-distinta'])->assertJsonValidationErrors('current_password');
        $this->assertSame('marta@correo.test', $this->user->fresh()->email);

        $this->actingAs($this->user)->putJson($url, ['email' => 'nuevo@correo.test', 'current_password' => 'secreta123'])->assertOk();
        $this->assertSame('nuevo@correo.test', $this->user->fresh()->email);
    }

    public function test_cambiar_la_contrasena_cierra_las_demas_sesiones(): void
    {
        $url = "/api/v1/users/{$this->user->id}";

        $this->actingAs($this->user)->putJson($url, ['password' => 'nueva-clave-1'])->assertJsonValidationErrors('current_password');
        $this->actingAs($this->user)->putJson($url, ['password' => 'nueva-clave-1', 'current_password' => 'secreta123'])->assertOk();

        $this->assertTrue(Hash::check('nueva-clave-1', $this->user->fresh()->password));
        $this->assertSame(2, (int) $this->user->fresh()->session_version);
    }

    public function test_el_nombre_se_cambia_sin_contrasena(): void
    {
        $this->actingAs($this->user)->putJson("/api/v1/users/{$this->user->id}", ['username' => 'marta2'])->assertOk();
    }

    public function test_un_nombre_no_puede_ser_enorme_ni_tener_caracteres_ocultos(): void
    {
        $url      = "/api/v1/users/{$this->user->id}";
        $register = ['email' => 'otra@correo.test', 'password' => 'secreta123', 'password_confirmation' => 'secreta123'];

        // En los extremos ya los recorta Laravel. Espacio de ancho cero, cambio de sentido del texto, relleno invisible y espacio duro
        foreach ([str_repeat('a', 31), 'ab', "mar\u{200B}ta", "mar\u{202E}ta", "mar\u{3164}ta", "mar\u{00A0}ta"] as $name) {
            $this->actingAs($this->user)->putJson($url, ['username' => $name])->assertJsonValidationErrors('username');
            $this->postJson('/api/v1/register', ['username' => $name] + $register)->assertJsonValidationErrors('username');
        }

        foreach (['Ñandú García', '李小龍', 'marta 🐱'] as $name) {
            $this->actingAs($this->user)->putJson($url, ['username' => $name])->assertOk();
        }
    }

    public function test_un_nombre_antiguo_no_impide_cambiar_otros_datos(): void
    {
        $name = str_repeat('x', 40);
        $this->user->forceFill(['username' => $name])->save();

        $this->actingAs($this->user)->putJson("/api/v1/users/{$this->user->id}", [
            'username' => $name, 'email' => 'nuevo@correo.test', 'current_password' => 'secreta123',
        ])->assertOk();
    }

    public function test_no_se_ve_quien_es_de_la_administracion(): void
    {
        $admin = User::create(['username' => 'jefa', 'email' => 'jefa@correo.test', 'password' => 'secreta123', 'role' => 'admin', 'is_guest' => false]);

        $row = $this->actingAs($this->user)->getJson('/api/v1/users?search=jefa')->assertOk()->json('data.0');
        $this->assertArrayNotHasKey('role', $row);
        $this->assertArrayNotHasKey('hasPassword', $row);

        $this->assertSame('admin', $this->actingAs($admin)->getJson('/api/v1/users?search=jefa')->json('data.0.role'));
    }

    public function test_un_filtro_mal_formado_no_da_error(): void
    {
        $this->actingAs($this->user)->getJson('/api/v1/users?search[]=a&sortField[]=b')->assertOk();
    }

    public function test_el_arranque_no_restaura_al_administrador(): void
    {
        foreach (['SUPER_ADMIN_EMAIL' => 'jefa@correo.test', 'SUPER_ADMIN_USERNAME' => 'jefa', 'SUPER_ADMIN_PASSWORD' => 'clave-inicial'] as $key => $value) {
            $_ENV[$key] = $_SERVER[$key] = $value;
        }

        $this->seed(DatabaseSeeder::class);
        $admin = User::where('role', 'admin')->sole();
        $admin->update(['email' => 'otro@correo.test', 'password' => 'clave-cambiada']);

        $this->seed(DatabaseSeeder::class);
        $this->assertTrue(Hash::check('clave-cambiada', User::where('role', 'admin')->sole()->password));

        unset($_ENV['SUPER_ADMIN_EMAIL'], $_ENV['SUPER_ADMIN_USERNAME'], $_ENV['SUPER_ADMIN_PASSWORD'], $_SERVER['SUPER_ADMIN_EMAIL'], $_SERVER['SUPER_ADMIN_USERNAME'], $_SERVER['SUPER_ADMIN_PASSWORD']);
    }
}
