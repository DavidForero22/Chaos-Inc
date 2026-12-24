<?php
// app/Jobs/CheckVictoryJob.php

namespace App\Jobs;

use App\Events\RoomStateUpdated;
use App\Services\Game\Engine\TurnService;
use App\Services\Game\Status\GameFinalizationService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Redis;

class CheckVictoryJob implements ShouldQueue
{
    use Queueable, Middleware\SerializesRoom;

    public function __construct(
        private readonly string $roomId,
        private readonly string $token
    ) {}

    public function handle(GameFinalizationService $finalizationService, TurnService $turnService): void
    {
        $currentToken = Redis::get("room:{$this->roomId}:ending_grace_period");

        // Si la llave no existe, o si el token es distinto al de este Job, abortar
        // Esto evita que un Job viejo ejecute la victoria de una desconexión nueva
        if ($currentToken !== $this->token) {
            return;
        }

        Redis::del("room:{$this->roomId}:ending_grace_period");

        $roomStateKey = "room:{$this->roomId}:state";

        if (!Redis::exists($roomStateKey) || Redis::hget($roomStateKey, 'game_over') === '1') {
            return;
        }

        $winnerRole = $finalizationService->resolveDisconnectionWinner($this->roomId);

        // Alguien volvió durante la gracia: la partida continúa y hay que reanudar el reloj
        if ($winnerRole === null) {
            $turnService->resumeTurnTimer($this->roomId);
            event(new RoomStateUpdated($this->roomId));
            return;
        }

        $finalizationService->finalizeVictory($this->roomId, $winnerRole, true);
    }
}
