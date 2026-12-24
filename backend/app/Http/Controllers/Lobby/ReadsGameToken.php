<?php
// app/Http/Controllers/Lobby/ReadsGameToken.php

namespace App\Http\Controllers\Lobby;

use Illuminate\Http\Request;

trait ReadsGameToken
{
    private function gameToken(Request $request): ?string
    {
        $token = $request->header('X-Game-Token') ?? $request->input('game_token') ?? $request->query('game_token');

        return is_string($token) && $token !== '' ? $token : null;
    }
}
