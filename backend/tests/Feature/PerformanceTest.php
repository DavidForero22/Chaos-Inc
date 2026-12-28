<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** El historial de partidas no puede costar más consultas cuanto más se juega */
class PerformanceTest extends TestCase
{
    /** Solo las tablas necesarias: otras migraciones usan SQL propio de MySQL */
    protected function setUp(): void
    {
        parent::setUp();

        foreach ([
            '0001_01_01_000000_create_users_table',
            '2026_02_19_210732_create_games_table',
            '2026_05_07_014750_create_cards_table',
            '2026_05_07_014758_create_game_card_usage_table',
            '2026_05_07_014815_create_achievements_tables',
            '2026_05_18_011329_friendships',
            '2026_12_22_100000_add_moderation_fields_to_users_table',
            '2026_12_22_100100_add_duration_to_games_table',
            '2026_12_23_100000_add_look_to_users_table',
            '2026_12_24_140000_add_session_version_to_users_table',
            '2026_12_24_160000_add_leaderboard_index_to_users_table',
        ] as $file) {
            $this->artisan('migrate', ['--path' => "database/migrations/{$file}.php"])->assertSuccessful();
        }

        Schema::create('game_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_id');
            $table->foreignId('user_id')->nullable();
            $table->boolean('is_guest')->default(false);
            $table->string('display_name');
            $table->string('role');
            foreach (['has_won', 'is_dead', 'damage_dealt', 'damage_received', 'healing_done', 'cards_played', 'passives_played', 'eliminations', 'dodged_attacks', 'cards_stolen', 'boss_healing_done'] as $stat) {
                $table->integer($stat)->default(0);
            }
            $table->timestamps();
        });
        $this->artisan('migrate', ['--path' => 'database/migrations/2026_12_28_100000_mark_games_with_bots.php'])->assertSuccessful();
    }

    private function play(User $user, int $games): void
    {
        foreach (range(1, $games) as $ignored) {
            $id = DB::table('games')->insertGetId(['winner_role' => 'boss', 'total_rounds' => 3, 'total_eliminations' => 1, 'created_at' => now()]);
            DB::table('game_user')->insert(['game_id' => $id, 'user_id' => $user->id, 'display_name' => $user->username, 'role' => 'boss', 'created_at' => now()]);
            foreach ([1, 2] as $card) {
                DB::table('game_card_usage')->insert(['game_id' => $id, 'user_id' => $user->id, 'card_id' => $card, 'card_name' => 'x', 'times_played' => 1]);
            }
        }
    }

    private function queriesFor(User $user, string $url): int
    {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->actingAs($user->fresh())->getJson($url)->assertOk();

        return count(DB::getQueryLog());
    }

    public function test_el_historial_cuesta_las_mismas_consultas_con_mas_partidas(): void
    {
        foreach ([1 => 'Ataque', 2 => 'Té'] as $id => $name) {
            DB::table('cards')->insert(['id' => $id, 'base_name' => $name, 'type' => 'attack', 'category' => 'normal']);
        }
        $user = User::create(['username' => 'marta', 'email' => 'marta@correo.test', 'password' => 'secreta123', 'is_guest' => false]);

        // La primera petición hace una consulta de más: anota la última visita
        $this->queriesFor($user, '/api/v1/me/games');

        foreach (['/api/v1/me/games', "/api/v1/users/{$user->id}/games", "/api/v1/users/{$user->id}"] as $url) {
            $this->play($user, 2);
            $few = $this->queriesFor($user, $url);
            $this->play($user, 6);
            $this->assertSame($few, $this->queriesFor($user, $url), $url);
        }

        $this->actingAs($user->fresh())->getJson('/api/v1/me/games')
            ->assertJsonPath('data.0.players.0.cardUsages.0.name', 'Ataque');
    }

    public function test_el_perfil_no_repite_el_historial(): void
    {
        $user = User::create(['username' => 'marta', 'email' => 'marta@correo.test', 'password' => 'secreta123', 'is_guest' => false]);

        $this->actingAs($user)->getJson("/api/v1/users/{$user->id}")->assertOk()->assertJsonMissingPath('data.games');
    }

    public function test_una_partida_guarda_esquivas_y_robos(): void
    {
        app(\App\Services\Admin\GameService::class)->createGame([
            'winner_role' => 'boss', 'total_rounds' => 3, 'total_eliminations' => 0,
            'players' => [[
                'user_id' => null, 'is_guest' => true, 'display_name' => 'j1', 'has_won' => true, 'role' => 'boss',
                'damage_dealt' => 0, 'damage_received' => 0, 'cards_played' => 5, 'eliminations' => 0,
                'dodged_attacks' => 2, 'cards_stolen' => 3,
            ]],
        ]);

        $this->assertDatabaseHas('game_user', ['display_name' => 'j1', 'dodged_attacks' => 2, 'cards_stolen' => 3]);
    }
}
