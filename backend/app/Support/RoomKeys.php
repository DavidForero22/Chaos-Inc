<?php
// app/Support/RoomKeys.php

namespace App\Support;

use Illuminate\Redis\Connections\PhpRedisConnection;
use Illuminate\Support\Facades\Redis;

/**
 * Busca claves de una sala por partes (SCAN). KEYS recorre todo Redis de una vez y,
 * mientras tanto, no deja que responda a ninguna otra partida.
 */
final class RoomKeys
{
    /** @return list<string> Claves sin el prefijo de la conexión, listas para usarlas con Redis:: */
    public static function matching(string $pattern): array
    {
        $prefix = (string) config('database.redis.options.prefix', '');
        // phpredis 6.1 y posteriores empiezan en null: con '0' creen que ya han terminado
        $start  = Redis::connection() instanceof PhpRedisConnection && version_compare((string) phpversion('redis'), '6.1.0', '>=') ? null : '0';
        $cursor = $start;
        $found  = [];

        do {
            $page = Redis::scan($cursor, ['match' => $prefix . $pattern, 'count' => 1000]);
            if (!is_array($page)) {
                break;
            }

            [$cursor, $keys] = $page;
            foreach ($keys as $key) {
                $found[substr($key, strlen($prefix))] = true; // SCAN puede repetir claves
            }
        } while ((string) $cursor !== '0' && $cursor !== null);

        return array_map('strval', array_keys($found));
    }
}
