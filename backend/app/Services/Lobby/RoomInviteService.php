<?php
// app/Services/Lobby/RoomInviteService.php

namespace App\Services\Lobby;

use App\Events\InboxChanged;
use App\Events\RoomStateUpdated;
use App\Exceptions\GameException;
use App\Exceptions\RoomException;
use App\Models\User;
use App\Support\CastHelper;
use App\Support\FriendPresence;
use App\Support\SoloRoom;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;

/**
 * Invitaciones a una sala que todavía espera. Viven con ella (`room:{id}:invites`, a quién → quién y cuándo)
 * y cada persona guarda en qué salas la esperan (`user:{id}:invites`). Con invitación se entra sin clave.
 */
class RoomInviteService
{
    /** Invitaciones sin contestar que puede tener una sala a la vez */
    private const MAX_PENDING = 20;

    private const PAGE_SIZE = 20;

    /** Segundos hasta que alguien puede volver a invitar a la misma persona, y si ha dicho que no */
    private const WAIT_AGAIN = 30;
    private const WAIT_AFTER_NO = 120;

    /** Orden de la lista: primero quien puede venir ahora */
    private const ORDER = [
        FriendPresence::ONLINE  => 0,
        FriendPresence::IN_ROOM => 1,
        FriendPresence::PLAYING => 2,
        FriendPresence::OFFLINE => 3,
        FriendPresence::HERE    => 4,
    ];

    public function __construct(private readonly FriendPresence $presence) {}

    public function invite(string $roomId, User $from, User $to): void
    {
        $info = $this->openRoom($roomId);
        $this->ensureCanInvite($roomId, $info, (string) $from->id);

        if ($to->is_guest || $from->friendshipWith($to)?->status !== 'accepted') {
            throw new RoomException(RoomException::NOT_FRIENDS, __('rooms.solo_invitas_amigos'), 403);
        }

        $currentRoom = Redis::get("player:{$to->id}:room");
        if ($currentRoom === $roomId) {
            throw new RoomException(RoomException::ALREADY_IN_ROOM, __('rooms.ya_esta_en_la_sala', ['name' => $to->username]), 409);
        }
        if ($currentRoom && Redis::exists("room:{$currentRoom}:info")) {
            throw new RoomException(RoomException::ALREADY_IN_ANOTHER_ROOM, __('rooms.esta_en_otra_sala', ['name' => $to->username]), 409);
        }

        if ($this->isFull($roomId, $info)) {
            throw new RoomException(RoomException::ROOM_FULL, __('rooms.sala_esta_llena'), 409);
        }

        $pending = Redis::hgetall("room:{$roomId}:invites");
        if (isset($pending[$to->id])) {
            throw new RoomException(RoomException::ALREADY_INVITED, __('rooms.ya_tiene_invitacion', ['name' => $to->username]), 409);
        }
        if (count($pending) >= self::MAX_PENDING) {
            throw new RoomException(RoomException::ALREADY_INVITED, __('rooms.demasiadas_invitaciones'), 409);
        }

        // Cada invitación suena en casa de la otra persona: no se puede insistir
        if (!Redis::set($this->waitKey($from->id, $to->id), 1, 'EX', self::WAIT_AGAIN, 'NX')) {
            throw new RoomException(RoomException::ALREADY_INVITED, __('rooms.espera_para_invitar', ['name' => $to->username]), 409);
        }

        $invite = ['from' => (string) $from->id, 'at' => now()->timestamp];
        Redis::hset("room:{$roomId}:invites", (string) $to->id, json_encode($invite));
        Redis::expire("room:{$roomId}:invites", 86400);
        Redis::sadd("user:{$to->id}:invites", $roomId);
        Redis::expire("user:{$to->id}:invites", 86400);

        InboxChanged::tell($to->id, InboxChanged::INVITE, $this->describe($roomId, $info, $invite, $from));
        event(new RoomStateUpdated($roomId));
    }

    /** La retira quien la envió o quien lidera la sala */
    public function cancel(string $roomId, User $user, string $guestId): void
    {
        $info   = $this->openRoom($roomId);
        $invite = $this->find($roomId, $guestId);

        if ($invite && !in_array((string) $user->id, [$invite['from'], (string) $info['owner_id']], true)) {
            throw new RoomException(RoomException::NOT_LEADER, __('rooms.no_puedes_retirar_invitacion'), 403);
        }

        if ($invite) {
            $this->forget($roomId, [$guestId]);
            event(new RoomStateUpdated($roomId));
        }
    }

    /** «Ahora no»: se avisa a quien invitó. Si la invitación ya no estaba, no pasa nada */
    public function decline(string $roomId, User $user): void
    {
        $invite = $this->find($roomId, (string) $user->id);
        $this->forget($roomId, [(string) $user->id]);

        if ($invite) {
            Redis::setex($this->waitKey($invite['from'], $user->id), self::WAIT_AFTER_NO, 1);
            InboxChanged::tell((int) $invite['from'], InboxChanged::INVITE_DECLINED, ['room_id' => $roomId, 'user_id' => (string) $user->id, 'name' => $user->username]);
            event(new RoomStateUpdated($roomId));
        }
    }

    public function isInvited(string $roomId, string $playerId): bool
    {
        return Redis::hexists("room:{$roomId}:invites", $playerId);
    }

    /**
     * Quita invitaciones y avisa a quien las tenía, para que no se quede con una que no vale.
     *
     * @param string[]|null $guestIds Sin esto, todas: la sala empieza o se cierra
     */
    public function forget(string $roomId, ?array $guestIds = null): void
    {
        $invited  = array_map('strval', Redis::hkeys("room:{$roomId}:invites"));
        $guestIds = $guestIds === null ? $invited : array_intersect($guestIds, $invited);

        foreach ($guestIds as $guestId) {
            Redis::hdel("room:{$roomId}:invites", $guestId);
            Redis::srem("user:{$guestId}:invites", $roomId);
        }

        InboxChanged::tell(array_values($guestIds), InboxChanged::INVITE_CLOSED, ['room_id' => $roomId]);
    }

    /** Quien se va de la sala deja de guardar sillas */
    public function forgetFrom(string $roomId, string $playerId): void
    {
        $sent = array_filter(Redis::hgetall("room:{$roomId}:invites"), fn($invite) => (json_decode($invite, true)['from'] ?? null) === $playerId);

        if ($sent) {
            $this->forget($roomId, array_map('strval', array_keys($sent)));
        }
    }

    /** Las invitaciones de la sala sin contestar, para enseñarlas en sus sillas */
    public function pending(string $roomId, User $viewer): array
    {
        $this->ensureIsInside($roomId, (string) $viewer->id);

        $invites = array_map(fn($invite) => json_decode($invite, true), Redis::hgetall("room:{$roomId}:invites"));
        $users   = User::whereIn('id', [...array_keys($invites), ...array_column($invites, 'from')])->get(['id', 'username', 'look'])->keyBy('id');

        return collect($invites)
            ->filter(fn($invite, $guestId) => $users->has($guestId))
            ->sortBy('at')
            ->map(fn($invite, $guestId) => [
                'id'        => (string) $guestId,
                'name'      => $users[$guestId]->username,
                'look'      => $users[$guestId]->look,
                'from_id'   => (string) $invite['from'],
                'from_name' => $users->get($invite['from'])?->username,
            ])
            ->values()
            ->all();
    }

    /** Los amigos de una persona por tandas, con los conectados delante */
    public function friends(string $roomId, User $user, string $search = '', int $page = 1): array
    {
        $this->ensureCanInvite($roomId, $this->openRoom($roomId), (string) $user->id);

        $friends  = $user->friendsOfMine()->get(['users.id', 'username', 'look', 'last_seen_at'])
            ->merge($user->friendOf()->get(['users.id', 'username', 'look', 'last_seen_at']))
            ->unique('id');
        $total    = $friends->count();
        $presence = $this->presence->of($friends, $roomId);
        $invited  = Redis::hgetall("room:{$roomId}:invites");

        $search = $this->plain($search);
        $found  = $friends
            ->filter(fn(User $friend) => $search === '' || str_contains($this->plain($friend->username), $search))
            ->sortBy(fn(User $friend) => self::ORDER[$presence[$friend->id]] . $this->plain($friend->username))
            ->values();

        return [
            'data' => $found->forPage($page, self::PAGE_SIZE)->map(fn(User $friend) => [
                'id'      => (string) $friend->id,
                'name'    => $friend->username,
                'look'    => $friend->look,
                'status'  => $presence[$friend->id],
                'invited' => isset($invited[$friend->id]),
            ])->values()->all(),
            'total'    => $total,
            'online'   => count(array_filter($presence, fn($status) => $status !== FriendPresence::OFFLINE)),
            'has_more' => $found->count() > $page * self::PAGE_SIZE,
        ];
    }

    /** Las invitaciones que siguen valiendo, de la más nueva a la más antigua. De paso, olvida las demás */
    public function inbox(User $user): array
    {
        $found = [];
        foreach (Redis::smembers("user:{$user->id}:invites") as $roomId) {
            $invite = $this->find($roomId, (string) $user->id);
            $info   = Redis::hgetall("room:{$roomId}:info");

            if ($invite && $info && Redis::hget("room:{$roomId}:state", 'status') === 'waiting') {
                $found[] = compact('roomId', 'invite', 'info');
            } else {
                Redis::srem("user:{$user->id}:invites", $roomId);
            }
        }

        $senders = User::whereIn('id', array_map(fn($item) => $item['invite']['from'], $found))->get(['id', 'username', 'look'])->keyBy('id');

        return collect($found)
            ->filter(fn($item) => $senders->has($item['invite']['from']))
            ->sortByDesc(fn($item) => $item['invite']['at'])
            ->map(fn($item) => $this->describe($item['roomId'], $item['info'], $item['invite'], $senders[$item['invite']['from']]))
            ->values()
            ->all();
    }

    private function describe(string $roomId, array $info, array $invite, User $from): array
    {
        return [
            'room_id'     => $roomId,
            'room_name'   => $info['name'],
            'players'     => (int) Redis::scard("room:{$roomId}:players"),
            'max_players' => (int) $info['max_players'],
            'is_full'     => $this->isFull($roomId, $info),
            'from'        => ['id' => (string) $from->id, 'name' => $from->username, 'look' => $from->look],
            'at'          => (int) $invite['at'],
        ];
    }

    /** Un bot cede su sitio, así que solo cuentan las personas */
    private function isFull(string $roomId, array $info): bool
    {
        return SoloRoom::countPeople(Redis::smembers("room:{$roomId}:players")) >= (int) $info['max_players'];
    }

    private function find(string $roomId, string $guestId): ?array
    {
        return json_decode(Redis::hget("room:{$roomId}:invites", $guestId) ?: 'null', true);
    }

    /** @return array Los datos de la sala, si todavía espera */
    private function openRoom(string $roomId): array
    {
        $info = Redis::hgetall("room:{$roomId}:info");

        if (!$info) {
            throw new RoomException(RoomException::ROOM_NOT_FOUND, __('rooms.sala_no_existe'), 404);
        }
        if (Redis::hget("room:{$roomId}:state", 'status') !== 'waiting') {
            throw new GameException(GameException::GAME_ALREADY_STARTED, __('rooms.partida_ya_ha_empezado'), 409);
        }

        return $info;
    }

    private function ensureIsInside(string $roomId, string $playerId): void
    {
        if (!Redis::sismember("room:{$roomId}:players", $playerId)) {
            throw new RoomException(RoomException::NOT_IN_ROOM, __('rooms.no_estas_en_la_sala'), 403);
        }
    }

    private function ensureCanInvite(string $roomId, array $info, string $playerId): void
    {
        $this->ensureIsInside($roomId, $playerId);

        // Las salas abiertas antes de existir esta opción no la guardan: se puede
        if ((string) $info['owner_id'] !== $playerId && !CastHelper::toBool($info['can_invite'] ?? 1)) {
            throw new RoomException(RoomException::NOT_LEADER, __('rooms.solo_lider_invita'), 403);
        }
    }

    /** Sin tildes ni mayúsculas, para buscar y ordenar */
    private function plain(string $text): string
    {
        return mb_strtolower(Str::ascii(trim($text)));
    }

    private function waitKey(int|string $from, int|string $to): string
    {
        return "invite_wait:{$from}:{$to}";
    }
}
