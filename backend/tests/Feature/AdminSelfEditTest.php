<?php

namespace Tests\Feature;

use App\Models\User;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** Desde la administración nadie puede cambiar su propia cuenta */
class AdminSelfEditTest extends TestCase
{
    private User $admin;

    /** Solo las tablas necesarias: otras migraciones usan SQL propio de MySQL */
    protected function setUp(): void
    {
        parent::setUp();

        foreach (['0001_01_01_000000_create_users_table', '2026_12_22_100000_add_moderation_fields_to_users_table', '2026_12_23_100000_add_look_to_users_table'] as $file) {
            $this->artisan('migrate', ['--path' => "database/migrations/{$file}.php"])->assertSuccessful();
        }

        $this->admin = User::create(['username' => 'jefa', 'email' => 'jefa@example.com', 'password' => 'secreta123', 'is_guest' => false]);
        $this->admin->forceFill(['role' => 'admin', 'total_xp' => 500])->save();
    }

    public static function managementFields(): array
    {
        return [
            'rol'                => [['role' => 'user']],
            'experiencia'        => [['resetXp' => true]],
            'logros'             => [['activeAchievements' => []]],
            'desvincular google' => [['unlinkGoogle' => true]],
        ];
    }

    #[DataProvider('managementFields')]
    public function test_no_puede_administrar_su_propia_cuenta(array $data): void
    {
        $this->actingAs($this->admin)->putJson("/api/v1/users/{$this->admin->id}", $data)->assertForbidden();

        $this->assertSame('admin', $this->admin->fresh()->role);
        $this->assertSame(500, (int) $this->admin->fresh()->total_xp);
    }

    public function test_no_puede_darse_una_contrasena_temporal_ni_renombrarse(): void
    {
        $before = $this->admin->password;

        $this->actingAs($this->admin)->postJson("/api/v1/users/{$this->admin->id}/temp-password")->assertForbidden();
        $this->actingAs($this->admin)->postJson("/api/v1/admin/users/{$this->admin->id}/rename", ['username' => 'otra'])->assertForbidden();

        $this->assertSame($before, $this->admin->fresh()->password);
        $this->assertSame('jefa', $this->admin->fresh()->username);
    }
}
