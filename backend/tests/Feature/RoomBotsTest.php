<?php

namespace Tests\Feature;

use App\Exceptions\GameException;
use App\Exceptions\RoomException;
use App\Jobs\BotMoveJob;
use App\Models\User;
use App\Services\Admin\RoomService;
use App\Services\Game\Bots\BotSeats;
use App\Services\Game\Engine\ExperienceService;
use App\Services\Game\LiveGameService;
use App\Services\Game\Status\DisconnectionService;
use App\Services\Game\Status\GameFinalizationService;
use App\Services\Lobby\LiveRoomService;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Redis;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\BotTestCase;

/** Bots sentados en una sala normal, con una o varias personas */
class RoomBotsTest extends BotTestCase
{
    public function test_quien_lidera_sienta_y_quita_bots(): void
    {
        $id = $this->room(maxPlayers: 4);
        $this->actingAs($this->user, 'sanctum');

        foreach ([1, 2, 3] as $_) {
            $this->postJson("/api/v1/rooms/{$id}/bots")->assertCreated();
        }
        $this->postJson("/api/v1/rooms/{$id}/bots")->assertStatus(409);

        $room = app(RoomService::class)->getRoom($id);
        $this->assertCount(3, array_filter($room['players'], fn($p) => $p['is_bot'] && $p['name'] && $p['look']));
        $this->assertCount(4, array_unique(array_column($room['players'], 'name')));
        $this->assertSame(30, $room['xp_share']);

        // El sitio que se queda libre lo ocupa el siguiente
        $this->deleteJson("/api/v1/rooms/{$id}/bots/-2")->assertOk();
        $this->deleteJson("/api/v1/rooms/{$id}/bots/-2")->assertNotFound();
        $this->deleteJson("/api/v1/rooms/{$id}/bots/{$this->me}")->assertNotFound();
        $this->assertSame(['-1', '-3'], app(BotSeats::class)->in($id));
        $this->postJson("/api/v1/rooms/{$id}/bots")->assertCreated();
        $this->assertSame(['-1', '-2', '-3'], app(BotSeats::class)->in($id));
    }

    public function test_nadie_mas_puede_y_solo_antes_de_empezar(): void
    {
        $id   = $this->room();
        $berta = $this->join($id, 'Berta');
        $live = app(LiveRoomService::class);

        try {
            $live->addBot($id, (string) $berta->id);
            $this->fail('Ha sentado a un bot alguien que no lidera la sala');
        } catch (RoomException $e) {
            $this->assertSame(RoomException::NOT_LEADER, $e->getErrorType());
        }

        $live->addBot($id, $this->me);
        app(LiveGameService::class)->startGame($id, $this->me);

        $this->expectException(GameException::class);
        $live->removeBot($id, $this->me, '-1');
    }

    public function test_en_una_sala_llena_un_bot_cede_su_sitio_a_una_persona(): void
    {
        $id = $this->room(maxPlayers: 4);
        $this->seat($id, 3);

        $this->join($id, 'Berta');
        $this->assertSame(['-1', '-2'], app(BotSeats::class)->in($id));
        $this->assertSame(65, app(RoomService::class)->getRoom($id)['xp_share']);

        $this->join($id, 'Leo');
        $this->join($id, 'Ana');
        $this->assertSame('0', Redis::hget("room:{$id}:info", 'has_bots'));

        $this->expectException(RoomException::class);
        $this->join($id, 'Hugo');
    }

    public function test_un_bot_no_se_llama_como_quien_entra(): void
    {
        $id = $this->room();
        $this->seat($id, 1);
        $name = Redis::hget("room:{$id}:player:-1:info", 'username');

        $this->join($id, $name);
        $this->assertNotSame($name, Redis::hget("room:{$id}:player:-1:info", 'username'));
    }

    public function test_un_bot_no_lidera_ni_se_queda_solo_en_la_sala(): void
    {
        $id    = $this->room();
        $berta = $this->join($id, 'Berta');
        $this->seat($id, 3);

        app(LiveRoomService::class)->leaveRoom($id, $this->me);
        $this->assertSame((string) $berta->id, Redis::hget("room:{$id}:info", 'owner_id'));

        app(LiveRoomService::class)->leaveRoom($id, (string) $berta->id);
        $this->assertSame(0, Redis::exists("room:{$id}:info"));
    }

    public function test_los_bots_dejan_un_margen_para_mirar_el_rol(): void
    {
        $id = $this->room();
        $this->seat($id, 3);
        Queue::assertNotPushed(BotMoveJob::class);

        app(LiveGameService::class)->startGame($id, $this->me);
        Queue::assertPushed(BotMoveJob::class, fn($job) => $job->delay === config('game.bots.role_wait'));
    }

    #[DataProvider('tables')]
    public function test_la_experiencia_depende_de_las_personas_de_la_mesa(int $people, int $win, int $loss): void
    {
        $id = $this->room();
        for ($i = 2; $i <= $people; $i++) {
            $this->join($id, "J{$i}");
        }
        $this->seat($id, 6 - $people);
        app(LiveGameService::class)->startGame($id, $this->me);
        $this->giveRole($id, $this->me, 'boss');
        app(GameFinalizationService::class)->finalizeVictory($id, 'boss');

        $this->assertSame($win, $this->user->fresh()->total_xp);
        $this->assertDatabaseHas('games', ['bots' => 6 - $people]);

        $summary = app(ExperienceService::class)->processPlayer(
            ['player_id' => '99', 'user_id' => null, 'is_guest' => true, 'has_won' => false, 'eliminations' => 0], null, ExperienceService::shareFor($people)
        );
        $this->assertSame($loss, $summary['total_earned']);
    }

    public static function tables(): array
    {
        return ['una' => [1, 30, 9], 'dos' => [2, 65, 20], 'tres' => [3, 100, 30], 'cinco' => [5, 100, 30]];
    }

    public function test_quien_se_fue_eliminado_conserva_su_resultado_aunque_se_vayan_todos(): void
    {
        $id    = $this->room();
        $berta = $this->join($id, 'Berta');
        $this->seat($id, 3);
        app(LiveGameService::class)->startGame($id, $this->me);

        $this->eliminate($id, $this->me);
        $this->giveRole($id, (string) $berta->id, 'union');
        app(DisconnectionService::class)->processInGameDisconnection($id, (int) $this->me);
        $this->assertSame('0', Redis::hget("room:{$id}:state", 'game_over'));

        // Berta abandona en su turno y en pie: ella no guarda nada
        $this->giveTurnTo($id, (string) $berta->id);
        app(DisconnectionService::class)->processInGameDisconnection($id, (int) $berta->id);

        $this->assertDatabaseHas('game_user', ['user_id' => $this->user->id]);
        $this->assertDatabaseMissing('game_user', ['user_id' => $berta->id]);
        $this->assertGreaterThan(0, $this->user->fresh()->total_xp);
    }

    private function room(int $maxPlayers = 6): string
    {
        return app(RoomService::class)->createRoom(
            ['name' => 'Sala', 'is_private' => false, 'max_players' => $maxPlayers, 'turn_timeout' => 60], $this->me, $this->user->username
        )['room_id'];
    }

    private function join(string $id, string $name): User
    {
        $user = $this->person($name);
        app(LiveRoomService::class)->joinRoom($id, (string) $user->id, $name);

        return $user;
    }

    private function seat(string $id, int $bots): void
    {
        for ($i = 0; $i < $bots; $i++) {
            app(LiveRoomService::class)->addBot($id, $this->me);
        }
    }
}
