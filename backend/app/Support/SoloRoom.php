<?php
// app/Support/SoloRoom.php

namespace App\Support;

use Illuminate\Support\Facades\Redis;

/**
 * Reglas propias de las partidas contra bots. Que haya bots en una mesa (`has_bots`) y que sea
 * de una sola persona (`is_solo`) son datos aparte: así se podrán sentar bots en una sala normal.
 */
final class SoloRoom
{
    /** Una sola persona contra bots: sin experiencia ni registro, y fuera de la lista de salas */
    public static function is(string $roomId): bool
    {
        return Redis::hget("room:{$roomId}:info", 'is_solo') === '1';
    }

    public static function hasBots(string $roomId): bool
    {
        return Redis::hget("room:{$roomId}:info", 'has_bots') === '1';
    }

    public static function isBot(string $roomId, int|string $playerId): bool
    {
        return Redis::hget("room:{$roomId}:player:{$playerId}:info", 'is_bot') === '1';
    }

    /** Nadie espera a quien juega contra bots: su turno no se acaba por tiempo */
    public static function hasNoClock(string $roomId, int|string $playerId): bool
    {
        return self::is($roomId) && !self::isBot($roomId, $playerId);
    }
}
