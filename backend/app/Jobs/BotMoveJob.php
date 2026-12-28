<?php
// app/Jobs/BotMoveJob.php

namespace App\Jobs;

use App\Services\Game\Bots\BotDirector;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/** Un vistazo de los bots a su mesa, un momento después de que haya cambiado algo */
class BotMoveJob implements ShouldQueue
{
    use Queueable, Middleware\SerializesRoom;

    public function __construct(
        private readonly string $roomId,
        private readonly string $token,
    ) {}

    public function handle(BotDirector $director): void
    {
        $director->look($this->roomId, $this->token);
    }
}
