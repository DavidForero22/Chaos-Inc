<?php
// app/Events/InboxChanged.php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;

/** Algo nuevo en el buzón de una o varias personas, estén donde estén de la web */
class InboxChanged implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets;

    /** Te invitan a una sala: `data` es la invitación */
    const INVITE = 'invite';
    /** Una invitación ya no vale: la sala ha empezado, se ha cerrado o la han retirado */
    const INVITE_CLOSED = 'invite_closed';
    /** A quien invitó: esa persona no puede ahora */
    const INVITE_DECLINED = 'invite_declined';
    /** Te envían una solicitud de amistad: `data` es la solicitud */
    const FRIEND_REQUEST = 'friend_request';
    /** La solicitud que te enviaron ya no está */
    const FRIEND_REQUEST_CLOSED = 'friend_request_closed';

    /** @param int[] $userIds */
    public function __construct(
        public readonly array $userIds,
        public readonly string $type,
        public readonly array $data,
    ) {}

    /** El buzón se lee también del servidor: si los avisos en directo fallan, lo demás sigue */
    public static function tell(int|array $userIds, string $type, array $data): void
    {
        $userIds = array_values(array_unique(array_map('intval', (array) $userIds)));

        if ($userIds) {
            rescue(fn() => event(new self($userIds, $type, $data)));
        }
    }

    public function broadcastWith(): array
    {
        return ['type' => $this->type, 'data' => $this->data];
    }

    public function broadcastOn(): array
    {
        return array_map(fn(int $id) => new PrivateChannel("users.{$id}"), $this->userIds);
    }

    public function broadcastAs(): string
    {
        return 'InboxChanged';
    }
}
