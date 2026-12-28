<?php
// app/Support/AttackScene.php

namespace App\Support;

use Illuminate\Support\Facades\Redis;

/**
 * Lo que la mesa tiene que ver de un ataque ya resuelto: quién lo lanza, con qué y cómo le ha ido
 * a cada objetivo. Un ataque que se puede esquivar no se enseña hasta que se responde.
 */
class AttackScene
{
    public const HIT = 'hit';
    public const DODGED = 'dodged';
    public const SHIELDED = 'shielded';

    private const ATTACK = 1;
    private const ATTACK_ALL = 7;

    /**
     * @param array<int|string, string> $results Resultado de cada objetivo, por su identificador
     * @return array{card_id: int, source: string, potato: bool, targets: array<int, array{id: string, result: string}>}|null
     */
    public static function of(string $roomId, int|string $attackerId, array $results, bool $massAttack = false): ?array
    {
        if (!$results) {
            return null;
        }

        return [
            ...self::weapon($roomId, $attackerId, $massAttack),
            'targets' => array_map(
                fn($id, $result) => ['id' => (string) $id, 'result' => $result],
                array_keys($results),
                $results,
            ),
        ];
    }

    /** El último despido, por si es el que cierra la partida */
    public static function rememberBlow(string $roomId, int|string $attackerId, int|string $targetId, bool $massAttack): void
    {
        Redis::hset("room:{$roomId}:state", 'last_blow', json_encode([
            ...self::weapon($roomId, $attackerId, $massAttack),
            'target' => (string) $targetId,
        ]));
    }

    private static function weapon(string $roomId, int|string $attackerId, bool $massAttack): array
    {
        return [
            'card_id' => $massAttack ? self::ATTACK_ALL : self::ATTACK,
            'source'  => (string) $attackerId,
            'potato'  => !$massAttack
                && Redis::hget("room:{$roomId}:player:{$attackerId}:turn_state", 'attacked_with_launcher') == 1,
        ];
    }
}
