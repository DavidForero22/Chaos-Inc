<?php
// app/Http/Middleware/SerializeRoom.php

namespace App\Http\Middleware;

use App\Support\RoomLock;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Las jugadas de una sala se atienden de una en una */
class SerializeRoom
{
    public function handle(Request $request, Closure $next): Response
    {
        $roomId = $request->route('id') ?? $request->route('room');

        return RoomLock::run("room:{$roomId}", fn() => $next($request));
    }
}
