<?php

namespace Tests\Feature;

use App\Events\RoomStateUpdated;
use App\Models\User;
use App\Support\CharacterLook;
use Database\Seeders\AchievementSeeder;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Redis;
use Tests\TestCase;

class CharacterLookTest extends TestCase
{
    /** Solo las tablas de usuarios, amigos y logros (al guardar el personaje se miran los logros): otras migraciones usan SQL propio de MySQL */
    protected function setUp(): void
    {
        parent::setUp();

        foreach (['0001_01_01_000000_create_users_table', '2026_05_07_014815_create_achievements_tables', '2026_05_18_011329_friendships', '2026_05_22_225709_user_discovered_cards', '2026_12_22_100000_add_moderation_fields_to_users_table', '2026_12_23_100000_add_look_to_users_table', '2026_12_29_110000_create_economy_tables'] as $file) {
            $this->artisan('migrate', ['--path' => "database/migrations/{$file}.php"])->assertSuccessful();
        }

        // Entrar en la web en días de fiesta da un logro
        $this->seed(AchievementSeeder::class);
    }

    private function user(string $name, bool $guest = false): User
    {
        return User::create(['username' => $name, 'email' => "{$name}@example.com", 'password' => 'secreta123', 'is_guest' => $guest]);
    }

    private function look(array $changes = []): array
    {
        return [...array_map(fn($options) => $options[1], CharacterLook::PIECES), 'frame' => 'base', 'backdrop' => 'liso', ...$changes];
    }

    /** Simula en qué sala está el jugador, sin tocar el Redis de verdad */
    private function inRoom(?string $status): void
    {
        Redis::shouldReceive('get')->andReturn($status ? 'ABC123' : null);
        Redis::shouldReceive('hget')->andReturn($status);
    }

    public function test_quien_no_ha_editado_tiene_siempre_el_mismo_personaje_valido(): void
    {
        foreach (range(1, 500) as $id) {
            $look = CharacterLook::forId($id);
            $this->assertSame($look, CharacterLook::forId($id));
            $this->assertTrue(validator(['look' => $look], CharacterLook::rules())->passes(), "id {$id}");
        }
    }

    public function test_guarda_el_personaje_y_lo_devuelve_en_la_sesion(): void
    {
        $this->inRoom(null);
        $user = $this->user('marta');

        $this->actingAs($user)->putJson("/api/v1/users/{$user->id}/look", ['look' => $this->look()])
            ->assertOk()->assertJsonPath('look.hair', 'pompadour');

        $this->actingAs($user->fresh())->getJson('/api/v1/me')->assertOk()->assertJsonPath('user.look', $this->look());
    }

    public function test_los_invitados_tambien_pueden(): void
    {
        $this->inRoom(null);
        $guest = $this->user('invitado', true);

        $this->actingAs($guest)->putJson("/api/v1/users/{$guest->id}/look", ['look' => $this->look()])->assertOk();
    }

    public function test_rechaza_piezas_que_no_existen_o_que_faltan(): void
    {
        $user = $this->user('dani');
        $send = fn($look) => $this->actingAs($user)->putJson("/api/v1/users/{$user->id}/look", ['look' => $look]);

        $send($this->look(['hair' => '<script>']))->assertStatus(422);
        $send($this->look(['skin' => 'red" onload="x']))->assertStatus(422);
        $send($this->look(['extra' => 'loquesea']))->assertStatus(422);
        $send(array_diff_key($this->look(), ['head' => 1]))->assertStatus(422);
        $send('traje')->assertStatus(422);

        $this->assertNull($user->fresh()->getRawOriginal('look'));
    }

    public function test_nadie_cambia_el_personaje_de_otro(): void
    {
        $other = $this->user('lucia');

        $this->actingAs($this->user('pablo'))->putJson("/api/v1/users/{$other->id}/look", ['look' => $this->look()])->assertForbidden();
        $this->assertNull($other->fresh()->getRawOriginal('look'));
    }

    public function test_en_la_sala_de_espera_avisa_a_los_demas(): void
    {
        Event::fake([RoomStateUpdated::class]);
        $this->inRoom('waiting');
        $user = $this->user('nuria');

        $this->actingAs($user)->putJson("/api/v1/users/{$user->id}/look", ['look' => $this->look()])->assertOk();
        Event::assertDispatched(RoomStateUpdated::class, fn($e) => $e->roomId === 'ABC123');
    }

    public function test_durante_la_partida_no_se_puede_cambiar(): void
    {
        $this->inRoom('in_game');
        $user = $this->user('iker');

        $this->actingAs($user)->putJson("/api/v1/users/{$user->id}/look", ['look' => $this->look()])->assertStatus(409);
        $this->assertNull($user->fresh()->getRawOriginal('look'));
    }

    public function test_ya_no_se_pueden_subir_fotos(): void
    {
        $user = $this->user('sara');

        $this->actingAs($user)->postJson("/api/v1/users/{$user->id}/avatar", [])->assertNotFound();
    }
}
