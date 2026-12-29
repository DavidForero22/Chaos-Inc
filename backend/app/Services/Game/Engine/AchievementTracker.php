<?php
// app/Services/Game/Engine/AchievementTracker.php

namespace App\Services\Game\Engine;

use App\Support\CastHelper;
use Illuminate\Support\Facades\Redis;

/**
 * Anota durante la partida los hechos que necesitan los logros.
 *
 * Las marcas permanentes van en el hash `stats` de cada jugador. Lo que solo vale
 * durante un turno va en `turn_tracker`, que se borra cuando empieza el siguiente.
 */
class AchievementTracker
{
    /**
     * Se llama con el estrés ya sumado y antes de comprobar la victoria,
     * para que el golpe que termina la partida también cuente.
     */
    public function damageDealt(
        string $roomId,
        int $attackerId,
        int $targetId,
        int $newStress,
        int $maxStress,
        bool $massAttack,
    ): void {
        $attackerStats = $this->statsKey($roomId, $attackerId);
        $targetStats   = $this->statsKey($roomId, $targetId);
        $targetInfo    = Redis::hgetall("room:{$roomId}:player:{$targetId}:info");

        // Quién fue el primero en estresarle (Rencor Laboral)
        Redis::hsetnx($targetStats, 'first_aggressor', $attackerId);

        // A un punto de la eliminación
        if ($newStress === $maxStress - 1) {
            Redis::hset($targetStats, 'critical_reached', 1);
        }

        if ($newStress < $maxStress) {
            return;
        }

        if ((string) Redis::hget($attackerStats, 'first_aggressor') === (string) $targetId) {
            Redis::hset($attackerStats, 'grudge_settled', 1);
        }

        // ¿Tú También, Bruto?: al terminar se mira si alguno era amigo suyo
        Redis::hset($attackerStats, "killed:{$targetId}", 1);

        if ($this->isBoss($targetInfo)) {
            Redis::hset($attackerStats, 'killed_boss', 1);
        }

        // Eliminar a los tuyos no se paga (CoinService)
        $attackerInfo = Redis::hgetall("room:{$roomId}:player:{$attackerId}:info");
        if ($this->sideOf($attackerInfo) === $this->sideOf($targetInfo)) {
            Redis::hset($attackerStats, "killed_own:{$targetId}", 1);
        }

        // Así Me lo Pagas y, para quien lo elimina, El Hombre que Vendió al Mundo: vale también el jefe interino, pero no un Secretario ya ascendido
        if (($targetInfo['role'] ?? '') === 'secretary' && !$this->isBoss($targetInfo)
            && $this->isBoss($attackerInfo)) {
            Redis::hset($targetStats, 'fired_by_boss', 1);
            Redis::hset($attackerStats, 'sold_secretary', 1);
        }

        if ((string) Redis::hget($targetStats, 'lost_turn_to') === (string) $attackerId) {
            Redis::hset($attackerStats, 'bathroom_layoff', 1);
        }

        // Solo se puede lanzar un ataque masivo por turno: contar por turno es contar por carta
        if ($massAttack && $this->countInTurn($roomId, 'mass_kills') >= 2) {
            Redis::hset($attackerStats, 'group_raid', 1);
        }
    }

    /**
     * Al lanzar una Inspección, antes de repartir los golpes: puede terminar la partida.
     */
    public function massAttackLaunched(string $roomId, int $attackerId): void
    {
        // Primero la cena de empresa y después los recortes, en el mismo turno
        if (Redis::hexists($this->trackerKey($roomId), "party:{$attackerId}")) {
            Redis::hset($this->statsKey($roomId, $attackerId), 'cake_lie', 1);
        }
    }

    /**
     * Cuando ya han respondido todos a una Inspección.
     *
     * @param int $avoided Rivales que la han esquivado o bloqueado.
     */
    public function massAttackResolved(string $roomId, int $attackerId, int $avoided): void
    {
        // Los 5 rivales de una mesa de 6, sin que ninguno encaje el golpe
        if ($avoided === 5) {
            Redis::hset($this->statsKey($roomId, $attackerId), 'failed_mass_attack', 1);
        }
    }

    /**
     * Resultado de unas Cañas.
     *
     * @param int[] $healedIds Jugadores a los que se les ha quitado estrés de verdad.
     */
    public function groupHealed(string $roomId, int $casterId, array $healedIds): void
    {
        $casterStats = $this->statsKey($roomId, $casterId);

        // ¡El pastel es una mentira!: por si después llega una Inspección
        $this->countInTurn($roomId, "party:{$casterId}");

        if (count($healedIds) >= 4) {
            Redis::hset($casterStats, 'open_bar', 1);
        }

        $caster = Redis::hgetall("room:{$roomId}:player:{$casterId}:info");

        // Un Secretario ascendido a Jefe ya no cuenta como Secretario
        if (($caster['role'] ?? '') !== 'secretary' || $this->isBoss($caster)) {
            return;
        }

        foreach ($healedIds as $healedId) {
            if ($healedId !== $casterId && $this->isBoss(Redis::hgetall("room:{$roomId}:player:{$healedId}:info"))) {
                Redis::hincrby($casterStats, 'boss_healing', 1);
            }
        }
    }

    /**
     * Se llama después de que una carta de $actorId le haya quitado cartas a $targetId.
     */
    public function cardsTaken(string $roomId, int $actorId, int $targetId): void
    {
        $hand = json_decode(Redis::get("room:{$roomId}:player:{$targetId}:hand") ?: '[]', true);
        $dead = CastHelper::toBool(Redis::hget("room:{$roomId}:player:{$targetId}:info", 'is_dead') ?? 0);

        if (!empty($hand) || $dead) {
            return;
        }

        $trackerKey = $this->trackerKey($roomId);
        Redis::hset($trackerKey, "emptied:{$targetId}", 1);

        $emptied = array_filter(Redis::hkeys($trackerKey), fn($field) => str_starts_with($field, 'emptied:'));

        if (count($emptied) >= 2) {
            Redis::hset($this->statsKey($roomId, $actorId), 'empty_desk', 1);
        }
    }

    /** El jugador ha fallado el reto del Laxante y pierde el turno */
    public function turnLost(string $roomId, int $playerId): void
    {
        $blockerId = Redis::hget("room:{$roomId}:player:{$playerId}:perks", 'blocked_by');

        if (!$blockerId) {
            return;
        }

        Redis::hset($this->statsKey($roomId, $playerId), 'lost_turn_to', $blockerId);
    }

    public function turnStarted(string $roomId, int $playerId): void
    {
        Redis::del($this->trackerKey($roomId));
        Redis::hdel($this->statsKey($roomId, $playerId), 'lost_turn_to');
    }

    private function countInTurn(string $roomId, string $field): int
    {
        $trackerKey = $this->trackerKey($roomId);
        $count = (int) Redis::hincrby($trackerKey, $field, 1);
        Redis::expire($trackerKey, 86400);

        return $count;
    }

    private function isBoss(array $info): bool
    {
        return ($info['role'] ?? '') === 'boss' || ($info['acting_boss'] ?? '0') === '1';
    }

    /** El Jefe, también el interino, y el Secretario van juntos */
    private function sideOf(array $info): string
    {
        return $this->isBoss($info) || ($info['role'] ?? '') === 'secretary' ? 'boss' : ($info['role'] ?? '');
    }

    private function statsKey(string $roomId, int $playerId): string
    {
        return "room:{$roomId}:player:{$playerId}:stats";
    }

    private function trackerKey(string $roomId): string
    {
        return "room:{$roomId}:turn_tracker";
    }
}
