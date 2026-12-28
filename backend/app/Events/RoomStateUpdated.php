<?php
// app/Events/RoomStateUpdated.php

namespace App\Events;

use App\Support\GameLog;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class RoomStateUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /** Sala cuyos cambios no se emiten por ahora: los bots están saltando al resultado */
    public static ?string $mutedRoom = null;

    public string $roomId;
    /** Texto suelto (solo depuración) o frases de GameLog::line() */
    public string|array|null $log;
    public ?array $cardAction;
    public ?array $achievementsUnlocked;
    public ?string $playerDrewExtraCard;
    public ?string $kickedPlayerId;
    public bool $roomClosed;
    /** Ataque ya resuelto, para la animación (AttackScene::of) */
    public ?array $scene;

    public function __construct(
        string $roomId,
        string|array|null $log = null,
        ?array $cardAction = null,
        ?array $achievementsUnlocked = null,
        ?string $playerDrewExtraCard = null,
        ?string $kickedPlayerId = null,
        bool $roomClosed = false,
        ?array $scene = null
    ) {
        $this->roomId = $roomId;
        $this->log = $log;
        $this->cardAction = $cardAction;
        $this->achievementsUnlocked = $achievementsUnlocked;
        $this->playerDrewExtraCard = $playerDrewExtraCard;
        $this->kickedPlayerId = $kickedPlayerId;
        $this->roomClosed = $roomClosed;
        $this->scene = $scene;
    }

    public function broadcastWhen(): bool
    {
        return $this->roomId !== self::$mutedRoom;
    }

    public function broadcastWith(): array
    {
        return [
            'roomId'                    => $this->roomId,
            'log_lines'                 => is_array($this->log) ? $this->log : null,
            'log_message'               => is_array($this->log) ? GameLog::text($this->log) : $this->log,
            'card_action'               => $this->cardAction,
            'achievement_notifications' => $this->achievementsUnlocked,
            'player_drew_extra_card'    => $this->playerDrewExtraCard,
            'kicked_player_id'          => $this->kickedPlayerId,
            'room_closed'               => $this->roomClosed,
            'scene'                     => $this->scene,
            'action_id'                 => self::currentActionId(),
        ];
    }

    /**
     * Identificador de la jugada que ha provocado el aviso. Quien la hizo ya recibe la mesa
     * en su respuesta, así que con esto sabe que no tiene que pedirla otra vez.
     * Es null cuando el aviso sale de una tarea en cola.
     */
    private static function currentActionId(): ?string
    {
        $id = request()->header('X-Action-Id');

        return is_string($id) && preg_match('/^[A-Za-z0-9-]{8,64}$/', $id) ? $id : null;
    }

    public function broadcastOn(): array
    {
        return [new PresenceChannel('room.' . $this->roomId)];
    }

    public function broadcastAs(): string
    {
        return 'RoomStateUpdated';
    }
}
