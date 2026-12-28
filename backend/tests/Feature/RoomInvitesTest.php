<?php

namespace Tests\Feature;

use App\Events\InboxChanged;
use App\Models\Friendship;
use App\Models\User;
use App\Services\Admin\RoomService;
use App\Services\Game\LiveGameService;
use App\Services\Lobby\LiveRoomService;
use App\Services\Lobby\RoomInviteService;
use App\Support\FriendPresence;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Redis;
use Tests\Support\BotTestCase;

/** Invitar a los amigos a una sala, el buzón y los avisos que suenan */
class RoomInvitesTest extends BotTestCase
{
    private User $nuria;

    protected function setUp(): void
    {
        parent::setUp();

        $this->nuria = $this->friend('Nuria');
        Event::fake([InboxChanged::class]);
    }

    public function test_la_invitacion_llega_al_buzon_y_deja_entrar_sin_clave(): void
    {
        $id = $this->room(['is_private' => true, 'password' => 'secreta123', 'name' => 'Viernes de recortes']);

        // Sin invitación, la clave hace falta
        $this->actingAs($this->nuria, 'sanctum')->postJson("/api/v1/rooms/{$id}/join")->assertForbidden();

        $this->invite($id, $this->nuria)->assertCreated();
        $this->assertTold($this->nuria, InboxChanged::INVITE);

        $this->actingAs($this->nuria, 'sanctum')->getJson('/api/v1/me/inbox')
            ->assertOk()
            ->assertJsonPath('invites.0.room_id', $id)
            ->assertJsonPath('invites.0.room_name', 'Viernes de recortes')
            ->assertJsonPath('invites.0.from.name', 'Chelo')
            ->assertJsonPath('invites.0.is_full', false);

        $this->postJson("/api/v1/rooms/{$id}/join")->assertOk();
        $this->assertTrue(Redis::sismember("room:{$id}:players", $this->nuria->id));

        // Ya está dentro: la invitación se ha gastado
        $this->assertSame([], app(RoomInviteService::class)->inbox($this->nuria));
        $this->assertTold($this->nuria, InboxChanged::INVITE_CLOSED);
    }

    public function test_pueden_llegar_varias_a_la_vez_y_la_mas_nueva_va_primero(): void
    {
        $first = $this->room();
        $this->invite($first, $this->nuria)->assertCreated();

        $this->travel(1)->minutes();
        $leo = $this->person('Leo');
        $this->befriend($leo, $this->nuria);
        $second = $this->room(owner: $leo);
        $this->invite($second, $this->nuria, $leo)->assertCreated();

        $this->assertSame([$second, $first], array_column(app(RoomInviteService::class)->inbox($this->nuria), 'room_id'));
    }

    public function test_quien_no_lidera_solo_invita_si_la_sala_lo_permite(): void
    {
        $berta = $this->friend('Berta');
        $this->befriend($berta, $this->nuria);
        $id = $this->room();
        app(LiveRoomService::class)->joinRoom($id, (string) $berta->id, 'Berta');

        $this->assertTrue(app(RoomService::class)->getRoom($id)['can_invite']);

        $settings = ['name' => 'Sala', 'is_private' => false, 'max_players' => 4, 'turn_timeout' => 60];
        $this->actingAs($this->user, 'sanctum')->putJson("/api/v1/rooms/{$id}", [...$settings, 'can_invite' => false])->assertOk();
        // Editar otra cosa no cambia el permiso
        $this->putJson("/api/v1/rooms/{$id}", $settings)->assertOk();
        $this->assertFalse(app(RoomService::class)->getRoom($id)['can_invite']);

        $this->invite($id, $this->nuria, $berta)->assertForbidden();
        $this->getJson("/api/v1/rooms/{$id}/invites/friends")->assertForbidden();
        $this->invite($id, $this->nuria)->assertCreated();

        $this->putJson("/api/v1/rooms/{$id}", [...$settings, 'can_invite' => true])->assertOk();
        $ana = $this->person('Ana');
        $this->befriend($ana, $berta);
        $this->invite($id, $ana, $berta)->assertCreated();
    }

    public function test_solo_a_amigos_con_cuenta_y_desde_dentro_de_la_sala(): void
    {
        $id = $this->room();

        $this->invite($id, $this->person('Desconocido'))->assertForbidden()->assertJsonPath('type', 'NOT_FRIENDS');
        $this->invite($id, $this->person('Visita', isGuest: true))->assertForbidden();

        // Una solicitud sin aceptar todavía no es una amistad
        $pending = $this->person('Pendiente');
        Friendship::create(['sender_id' => $pending->id, 'receiver_id' => $this->user->id, 'status' => 'pending']);
        $this->invite($id, $pending)->assertForbidden();

        // Nuria es amiga, pero no está en la sala
        $this->invite($id, $this->user, $this->nuria)->assertForbidden()->assertJsonPath('type', 'NOT_IN_ROOM');
        $this->getJson("/api/v1/rooms/{$id}/invites")->assertForbidden();
    }

    public function test_no_se_invita_a_quien_ya_esta_en_una_sala_ni_se_insiste(): void
    {
        $id   = $this->room(['max_players' => 6]);
        $leo  = $this->friend('Leo');
        $this->room(owner: $leo);

        $this->invite($id, $leo)->assertStatus(409)->assertJsonPath('type', 'ALREADY_IN_ANOTHER_ROOM');

        $this->invite($id, $this->nuria)->assertCreated();
        $this->invite($id, $this->nuria)->assertStatus(409)->assertJsonPath('type', 'ALREADY_INVITED');

        // Retirar y volver a enviar tampoco vale para que suene otra vez
        $this->deleteJson("/api/v1/rooms/{$id}/invites/{$this->nuria->id}")->assertOk();
        $this->invite($id, $this->nuria)->assertStatus(409);
    }

    public function test_ahora_no_avisa_a_quien_invito(): void
    {
        $id = $this->room();
        $this->invite($id, $this->nuria);

        $this->actingAs($this->nuria, 'sanctum')->postJson("/api/v1/me/invites/{$id}/decline")->assertOk();
        $this->postJson("/api/v1/me/invites/{$id}/decline")->assertOk();

        Event::assertDispatchedTimes(InboxChanged::class, 3); // invitación, cierre y respuesta
        Event::assertDispatched(InboxChanged::class, fn($e) => $e->type === InboxChanged::INVITE_DECLINED
            && $e->userIds === [$this->user->id] && $e->data['name'] === 'Nuria');
        $this->assertSame([], app(RoomInviteService::class)->pending($id, $this->user));
    }

    public function test_solo_retira_una_invitacion_quien_la_envio_o_quien_lidera(): void
    {
        $id    = $this->room(['max_players' => 5]);
        $berta = $this->friend('Berta');
        $leo   = $this->friend('Leo');
        $this->befriend($berta, $this->nuria);
        app(LiveRoomService::class)->joinRoom($id, (string) $berta->id, 'Berta');
        app(LiveRoomService::class)->joinRoom($id, (string) $leo->id, 'Leo');

        $this->invite($id, $this->nuria, $berta)->assertCreated();
        $this->assertSame('Berta', app(RoomInviteService::class)->pending($id, $leo)[0]['from_name']);

        $url = "/api/v1/rooms/{$id}/invites/{$this->nuria->id}";
        $this->actingAs($leo, 'sanctum')->deleteJson($url)->assertForbidden();
        $this->actingAs($this->user, 'sanctum')->deleteJson($url)->assertOk();
        $this->assertSame([], app(RoomInviteService::class)->inbox($this->nuria));
    }

    public function test_dejan_de_valer_si_la_sala_empieza_se_cierra_o_se_va_quien_invito(): void
    {
        $invites = app(RoomInviteService::class);
        $live    = app(LiveRoomService::class);

        $id = $this->room();
        $this->invite($id, $this->nuria);
        $live->addBot($id, $this->me);
        $live->addBot($id, $this->me);
        app(LiveGameService::class)->startGame($id, $this->me);
        $this->assertSame([], $invites->inbox($this->nuria));
        $this->assertTold($this->nuria, InboxChanged::INVITE_CLOSED);

        $leo = $this->person('Leo');
        $ana = $this->person('Ana');
        $this->befriend($leo, $this->nuria);
        $this->befriend($leo, $ana);
        $this->befriend($ana, $this->nuria);
        $second = $this->room(owner: $leo);
        $live->joinRoom($second, (string) $ana->id, 'Ana');
        $this->invite($second, $this->nuria, $ana)->assertCreated();
        $live->leaveRoom($second, (string) $ana->id);
        $this->assertSame([], $invites->inbox($this->nuria));

        $this->invite($second, $ana, $leo)->assertCreated();
        app(RoomService::class)->deleteRoom($second);
        $this->assertSame([], $invites->inbox($ana));
        $this->assertSame(0, Redis::exists("room:{$second}:invites"));
    }

    public function test_la_lista_trae_primero_a_quien_puede_venir_y_va_por_tandas(): void
    {
        $id = $this->room();
        $this->nuria->forceFill(['last_seen_at' => now()])->save();

        $playing = $this->friend('Abel');
        $theirs  = $this->room(owner: $playing);
        Redis::hset("room:{$theirs}:state", 'status', 'in_game');
        $this->room(owner: $this->friend('Zoe'));

        for ($i = 1; $i <= 20; $i++) {
            $this->friend(sprintf('Ámigo%02d', $i));
        }

        $this->invite($id, $this->nuria);
        $url  = "/api/v1/rooms/{$id}/invites/friends";
        $page = $this->getJson($url)->assertOk()->assertJsonPath('total', 23)->assertJsonPath('online', 3)->assertJsonPath('has_more', true);

        $this->assertSame(['Nuria', 'Zoe', 'Abel', 'Ámigo01'], array_slice(array_column($page['data'], 'name'), 0, 4));
        $this->assertSame([FriendPresence::ONLINE, FriendPresence::IN_ROOM, FriendPresence::PLAYING, FriendPresence::OFFLINE], array_slice(array_column($page['data'], 'status'), 0, 4));
        $this->assertTrue($page['data'][0]['invited']);

        $this->assertCount(3, $this->getJson("{$url}?page=2")->assertJsonPath('has_more', false)['data']);

        // El buscador no distingue tildes ni mayúsculas
        $this->assertSame(['Ámigo07'], array_column($this->getJson("{$url}?search=AMIGO07")['data'], 'name'));
    }

    public function test_una_solicitud_de_amistad_avisa_y_sale_en_el_buzon(): void
    {
        $leo = $this->person('Leo');

        $this->actingAs($leo, 'sanctum')->postJson("/api/v1/friends/{$this->user->id}/request")->assertCreated();
        $this->assertTold($this->user, InboxChanged::FRIEND_REQUEST);
        $this->postJson("/api/v1/friends/{$this->user->id}/request")->assertStatus(409);
        Event::assertDispatchedTimes(InboxChanged::class, 1);

        $this->actingAs($this->user, 'sanctum')->getJson('/api/v1/me/inbox')
            ->assertJsonPath('request_count', 1)
            ->assertJsonPath('requests.0.user.username', 'Leo');

        $this->actingAs($leo, 'sanctum')->postJson("/api/v1/friends/{$this->user->id}/cancel")->assertOk();
        $this->assertTold($this->user, InboxChanged::FRIEND_REQUEST_CLOSED);

        // Insistir no vuelve a sonar
        $this->postJson("/api/v1/friends/{$this->user->id}/request")->assertCreated();
        Event::assertDispatchedTimes(InboxChanged::class, 2);

        // Al contestar en una pestaña, el aviso se quita también de las demás
        $this->actingAs($this->user, 'sanctum')->postJson("/api/v1/friends/{$leo->id}/accept")->assertOk();
        Event::assertDispatchedTimes(InboxChanged::class, 3);
    }

    // =========================================================================

    private function friend(string $name): User
    {
        $friend = $this->person($name);
        $this->befriend($this->user, $friend);

        return $friend;
    }

    private function befriend(User $a, User $b): void
    {
        Friendship::create(['sender_id' => $a->id, 'receiver_id' => $b->id, 'status' => 'accepted']);
    }

    private function room(array $data = [], ?User $owner = null): string
    {
        $owner ??= $this->user;

        return app(RoomService::class)->createRoom(
            ['name' => 'Sala', 'is_private' => false, 'max_players' => 4, 'turn_timeout' => 60, ...$data],
            (string) $owner->id,
            $owner->username,
        )['room_id'];
    }

    private function invite(string $roomId, User $to, ?User $from = null): \Illuminate\Testing\TestResponse
    {
        return $this->actingAs($from ?? $this->user, 'sanctum')->postJson("/api/v1/rooms/{$roomId}/invites/{$to->id}");
    }

    private function assertTold(User $user, string $type): void
    {
        Event::assertDispatched(InboxChanged::class, fn($e) => $e->type === $type && $e->userIds === [$user->id]);
    }
}
