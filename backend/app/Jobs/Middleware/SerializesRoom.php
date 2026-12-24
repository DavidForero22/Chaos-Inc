<?php
// app/Jobs/Middleware/SerializesRoom.php

namespace App\Jobs\Middleware;

use App\Support\RoomLock;

/** Las tareas en cola esperan a que terminen las jugadas de su sala, y al revés */
trait SerializesRoom
{
    public function middleware(): array
    {
        $roomId = $this->roomId;

        return [new class($roomId) {
            public function __construct(private readonly string $roomId) {}

            public function handle(object $job, callable $next): void
            {
                RoomLock::run("room:{$this->roomId}", fn() => $next($job), 8);
            }
        }];
    }
}
