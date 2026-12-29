<?php

namespace Tests\Support;

use App\Models\User;
use App\Services\Game\Engine\TurnService;
use Database\Seeders\AchievementSeeder;
use Database\Seeders\CardSeeder;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** Partidas con bots, con el motor de verdad, Redis en memoria y las tablas que hacen falta para guardarlas */
abstract class BotTestCase extends TestCase
{
    protected User $user;
    protected string $me;

    protected function setUp(): void
    {
        parent::setUp();

        Redis::swap(new FakeRedis());
        Queue::fake();

        $this->migrate(
            '0001_01_01_000000_create_users_table',
            '2026_02_19_210732_create_games_table',
            '2026_05_07_014750_create_cards_table',
            '2026_05_07_014758_create_game_card_usage_table',
            '2026_05_07_014815_create_achievements_tables',
            '2026_05_18_011329_friendships',
            '2026_05_22_225709_user_discovered_cards',
            '2026_12_22_100000_add_moderation_fields_to_users_table',
            '2026_12_22_100100_add_duration_to_games_table',
            '2026_12_22_100300_create_announcements_and_settings_tables',
            '2026_12_23_100000_add_look_to_users_table',
            '2026_12_24_140000_add_session_version_to_users_table',
            '2026_12_29_110000_create_economy_tables',
        );

        // La migración de esta tabla usa SQL propio de MySQL
        Schema::create('game_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_id');
            $table->foreignId('user_id')->nullable();
            $table->boolean('is_guest')->default(false);
            $table->string('display_name');
            $table->string('role');
            foreach (['has_won', 'is_dead', 'damage_dealt', 'damage_received', 'healing_done', 'boss_healing_done', 'cards_played', 'passives_played', 'eliminations', 'dodged_attacks', 'cards_stolen'] as $stat) {
                $table->integer($stat)->default(0);
            }
            $table->timestamps();
        });
        $this->migrate('2026_12_28_100000_mark_games_with_bots');

        $this->seed(CardSeeder::class);
        $this->seed(AchievementSeeder::class);

        $this->user = $this->person('Chelo');
        $this->me   = (string) $this->user->id;
    }

    protected function person(string $name, bool $isGuest = false): User
    {
        return User::create(['username' => $name, 'email' => mb_strtolower($name) . '@correo.test', 'password' => 'secreta123', 'is_guest' => $isGuest]);
    }

    protected function giveTurnTo(string $id, string $player): void
    {
        Redis::hset("room:{$id}:state", 'current_turn_player_id', $player);
        app(TurnService::class)->startClock($id, $player, 60);
    }

    /** Le da ese rol, cambiándoselo a quien lo tenga */
    protected function giveRole(string $id, string $player, string $role): void
    {
        $mine = Redis::hget("room:{$id}:player:{$player}:info", 'role');

        foreach (Redis::smembers("room:{$id}:players") as $other) {
            if (Redis::hget("room:{$id}:player:{$other}:info", 'role') === $role) {
                Redis::hset("room:{$id}:player:{$other}:info", 'role', $mine);
                break;
            }
        }
        Redis::hset("room:{$id}:player:{$player}:info", 'role', $role);
    }

    /** Con el rol de Secretario, que no acaba la partida al caer */
    protected function eliminate(string $id, string $player): void
    {
        $this->giveRole($id, $player, 'secretary');
        Redis::hmset("room:{$id}:player:{$player}:info", ['is_dead' => 1, 'stress' => 4]);
    }

    protected function migrate(string ...$files): void
    {
        foreach ($files as $file) {
            $this->artisan('migrate', ['--path' => "database/migrations/{$file}.php"])->assertSuccessful();
        }
    }
}
