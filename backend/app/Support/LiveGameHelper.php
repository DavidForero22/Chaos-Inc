<?php
// app/Support/LiveGameHelper.php

namespace App\Support;

class LiveGameHelper
{
    /**
     * Segundos transcurridos desde la marca de inicio guardada en Redis.
     * Devuelve null si la partida no la tiene (partidas empezadas antes del cambio).
     */
    public static function durationSeconds(mixed $startedAt): ?int
    {
        $start = (int) $startedAt;
        if ($start <= 0) {
            return null;
        }

        return max(0, now('UTC')->timestamp - $start);
    }

    public static function generateRolesDistribution(int $count): array
    {
        $roleTable = [
            3 => ['boss' => 1, 'secretary' => 0, 'intern' => 1, 'union' => 1],
            4 => ['boss' => 1, 'secretary' => 1, 'intern' => 1, 'union' => 1],
            5 => ['boss' => 1, 'secretary' => 1, 'intern' => 1, 'union' => 2],
            6 => ['boss' => 1, 'secretary' => 1, 'intern' => 1, 'union' => 3],
        ];

        $distribution = $roleTable[$count] ?? $roleTable[6];
        $roles = [];

        foreach ($distribution as $role => $amount) {
            for ($i = 0; $i < $amount; $i++) {
                $roles[] = $role;
            }
        }

        return $roles;
    }
}
