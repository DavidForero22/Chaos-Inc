<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use App\Services\Auth\LoginThrottle;
use App\Services\Game\Engine\AchievementService;
use App\Support\SessionLimit;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Testing\TestResponse;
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

    private function login(string $password, string $ip, array $cookies = [], array $extra = []): TestResponse
    {
        // Los logros de fecha dependen del día en que se pasan las pruebas
        $this->mock(AchievementService::class)->shouldReceive('evaluateLoginAchievements')->andReturn([]);
        Auth::forgetGuards();
        $this->flushSession();
        $this->defaultCookies = $cookies;

        return $this->withCredentials()
            ->withHeader('Origin', config('app.frontend_url'))
            ->withServerVariables(['REMOTE_ADDR' => $ip])
            ->postJson('/api/v1/login', ['email' => 'marta@correo.test', 'password' => $password, ...$extra]);
    }

    /** Lo que hace el navegador al volver: solo tiene cookies, la sesión ya no existe */
    private function comeBack(array $cookies): TestResponse
    {
        Auth::forgetGuards();
        $this->flushSession();
        $this->defaultCookies = $cookies;

        return $this->withCredentials()->withHeader('Origin', config('app.frontend_url'))->getJson('/api/v1/users');
    }

    public function test_los_fallos_se_cuentan_por_cuenta_y_no_bloquean_a_su_duena(): void
    {
        $device = $this->login('secreta123', '203.0.113.200')->assertOk()->getCookie(LoginThrottle::COOKIE)->getValue();

        foreach (range(1, 10) as $i) {
            $this->login('mala-mala-1', "203.0.113.{$i}")->assertUnauthorized();
        }

        // Otra IP más: ni con la contraseña buena, ni con una cookie inventada
        $this->login('secreta123', '203.0.113.50')->assertStatus(429)->assertHeader('Retry-After')->assertJson(['errorType' => 'LOGIN_LOCKED']);
        $this->login('secreta123', '203.0.113.51', [LoginThrottle::COOKIE => 'inventada|firma'])->assertStatus(429);

        // Su navegador de siempre sigue entrando, pero tampoco tiene intentos infinitos
        $this->login('secreta123', '203.0.113.52', [LoginThrottle::COOKIE => $device])->assertOk();
        foreach (range(60, 69) as $i) {
            $this->login('mala-mala-1', "203.0.113.{$i}", [LoginThrottle::COOKIE => $device])->assertUnauthorized();
        }
        $this->login('mala-mala-1', '203.0.113.70', [LoginThrottle::COOKIE => $device])->assertStatus(429);

        $this->travel(16)->minutes();
        $this->login('secreta123', '203.0.113.80')->assertOk();
    }

    public function test_una_contrasena_antigua_pasa_a_argon2id_al_entrar(): void
    {
        User::where('id', $this->user->id)->toBase()->update(['password' => password_hash('secreta123', PASSWORD_BCRYPT, ['cost' => 4])]);

        $this->login('secreta123', '203.0.113.1')->assertOk();
        $this->assertStringStartsWith('$argon2id$', $this->user->fresh()->password);
        $this->login('secreta123', '203.0.113.2')->assertOk();
    }

    public function test_la_sesion_caduca_aunque_se_use(): void
    {
        $this->login('secreta123', '203.0.113.1')->assertOk();
        $this->travel(11)->hours();
        $this->getJson('/api/v1/users')->assertOk();
        $this->travel(2)->hours();
        $this->getJson('/api/v1/users')->assertUnauthorized();
    }

    public function test_recordarme_dura_30_dias_y_no_se_puede_alargar(): void
    {
        $response = $this->login('secreta123', '203.0.113.1', extra: ['remember' => true])->assertOk();
        $name     = Auth::guard('web')->getRecallerName();
        $recaller = [$name => $response->getCookie($name)->getValue()];
        $limit    = [SessionLimit::COOKIE => $response->getCookie(SessionLimit::COOKIE)->getValue()];

        $this->travel(29)->days();
        $this->comeBack($recaller + $limit)->assertOk();
        $this->comeBack($recaller)->assertUnauthorized();
        $this->comeBack($recaller + [SessionLimit::COOKIE => now()->addYear()->timestamp . '|' . explode('|', $limit[SessionLimit::COOKIE])[1]])->assertUnauthorized();

        // La sesión que se vuelve a abrir conserva la fecha del principio
        $this->comeBack($recaller + $limit)->assertOk();
        $this->travel(2)->days();
        $this->getJson('/api/v1/users')->assertUnauthorized();
        $this->comeBack($recaller + $limit)->assertUnauthorized();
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
