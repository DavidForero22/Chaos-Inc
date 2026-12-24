<?php
// app/Services/Auth/TokenService.php

namespace App\Services\Auth;

use App\Support\RoomKeys;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;

class TokenService
{
    public function refreshPlayerToken(string $roomId, string $playerName): string
    {
        $this->deletePlayerToken($roomId, $playerName);

        $gameToken = (string) Str::uuid();
        Redis::setex("room:{$roomId}:token:{$gameToken}", 86400, $playerName);
        return $gameToken;
    }

    public function deletePlayerToken(string $roomId, string $playerName): void
    {
        foreach (RoomKeys::matching("room:{$roomId}:token:*") as $key) {
            if (Redis::get($key) === $playerName) {
                Redis::del($key);
            }
        }
    }
}
