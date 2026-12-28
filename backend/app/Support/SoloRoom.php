<?php
// app/Support/SoloRoom.php

namespace App\Support;

use Illuminate\Support\Facades\Redis;

/**
 * Reglas propias de las partidas contra bots. Que haya bots en una mesa (`has_bots`) y que sea
 * de una sola persona (`is_solo`) son datos aparte: en una sala normal también se pueden sentar bots.
 */
final class SoloRoom
{
    /** Una sola persona contra bots: sin reloj de turno y fuera de la lista de salas */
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

    /** Los bots llevan número negativo; las cuentas y los invitados, no */
    public static function isBotId(int|string $playerId): bool
    {
        return (int) $playerId < 0;
    }

    /** @param array<int|string> $playerIds */
    public static function countPeople(array $playerIds): int
    {
        return count(array_filter($playerIds, fn($id) => !self::isBotId($id)));
    }

    /** Nadie espera a quien juega contra bots: su turno no se acaba por tiempo */
    public static function hasNoClock(string $roomId, int|string $playerId): bool
    {
        return self::is($roomId) && !self::isBot($roomId, $playerId);
    }
}
