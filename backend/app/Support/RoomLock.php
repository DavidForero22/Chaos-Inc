<?php
// app/Support/RoomLock.php

namespace App\Support;

use App\Exceptions\GameException;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;

/**
 * Procesa de una en una las operaciones de una misma sala. Sin esto, dos peticiones a la vez
 * leen la misma mano y la misma carta hace efecto dos veces.
 */
class RoomLock
{
    /** Si el proceso muere sin soltarlo, caduca solo */
    private const TTL_SECONDS = 15;

    /** Salas que ya tiene este proceso: se puede volver a pedir dentro de la misma operación */
    private static array $held = [];

    public static function run(string $name, callable $operation, float $waitSeconds = 3): mixed
    {
        if (isset(self::$held[$name])) {
            return $operation();
        }

        // Fuera de «room:*» para que borrar una sala no borre su cerrojo
        $key      = "lock:{$name}";
        $token    = Str::random(20);
        $deadline = microtime(true) + $waitSeconds;

        while (!Redis::set($key, $token, 'EX', self::TTL_SECONDS, 'NX')) {
            if (microtime(true) >= $deadline) {
                throw new GameException(GameException::INVALID_ACTION, 'La sala está ocupada. Vuelve a intentarlo.', 409);
            }
            usleep(25_000);
        }

        self::$held[$name] = true;

        try {
            return $operation();
        } finally {
            unset(self::$held[$name]);
            // Solo lo suelta quien lo tiene, por si ya había caducado
            Redis::eval("if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end return 0", 1, $key, $token);
        }
    }
}
