<?php
// app/Services/Game/Engine/CombatService.php

namespace App\Services\Game\Engine;

use App\Events\RoomStateUpdated;
use App\Support\AttackScene;
use App\Support\GameLog;
use App\Services\Game\Status\GameFinalizationService;
use App\Support\CastHelper;
use Illuminate\Support\Facades\Redis;

class CombatService
{
    public function __construct(
        protected GameFinalizationService $finalizationService
    ) {}

    public function applyDamageAndCheck(
        string $roomId,
        int $attackerId,
        int $targetId,
        bool $massAttack = false,
    ): void {
        if ($this->applyDamage($roomId, $attackerId, $targetId, $massAttack)) {
            $this->finalizationService->checkAndFinalizeVictory($roomId);
        }
    }

    /**
     * Suma el estrés sin comprobar la victoria. Devuelve true si el objetivo ha quedado eliminado.
     * Los ataques masivos la usan para resolver todos los golpes antes de cerrar la partida.
     */
    public function applyDamage(
        string $roomId,
        int $attackerId,
        int $targetId,
        bool $massAttack = false,
    ): bool {
        // Una reacción que llega con la partida ya cerrada no hace nada
        if (Redis::hget("room:{$roomId}:state", 'game_over') == 1) {
            return false;
        }

        $targetInfoKey    = "room:{$roomId}:player:{$targetId}:info";
        $targetStatsKey   = "room:{$roomId}:player:{$targetId}:stats";
        $attackerStatsKey = "room:{$roomId}:player:{$attackerId}:stats";
        $attackerInfoKey  = "room:{$roomId}:player:{$attackerId}:info";

        $role      = Redis::hget($targetInfoKey, 'role');
        $maxStress = ($role === 'boss') ? 5 : 4;

        Redis::hincrby($targetInfoKey, 'stress', 1);
        Redis::hincrby($targetStatsKey, 'damage_received', 1);
        Redis::hincrby($attackerStatsKey, 'damage_dealt', 1);

        $newStress = (int) Redis::hget($targetInfoKey, 'stress');

        app(AchievementTracker::class)->damageDealt(
            $roomId,
            $attackerId,
            $targetId,
            $newStress,
            $maxStress,
            $massAttack,
        );

        if ($newStress >= $maxStress) {
            Redis::hset($targetInfoKey, 'is_dead', 1);
            Redis::hincrby($attackerStatsKey, 'eliminations', 1);
            Redis::hset($targetStatsKey, 'luck_streak', 0);
            AttackScene::rememberBlow($roomId, $attackerId, $targetId, $massAttack);

            //  Guardar nombre de quien mató al jugador
            $killerName = Redis::hget($attackerInfoKey, 'username') ?: 'Desconocido';
            Redis::hset($targetInfoKey, 'killer_name', $killerName);
            $targetName = Redis::hget("room:{$roomId}:player:{$targetId}:info", 'username');
            event(new RoomStateUpdated($roomId, [GameLog::line('eliminated_by', [
                'target' => $targetName,
                'killer' => $killerName,
            ])]));

            return true;
        }

        return false;
    }

    /**
     * Obtiene la lista ordenada de jugadores que físicamente ocupan espacio en la mesa.
     */
    public function getActivePlayersInOrder(string $roomId): array
    {
        $turnOrderRaw = Redis::get("room:{$roomId}:turn_order") ?: '[]';
        $turnOrder    = json_decode($turnOrderRaw, true);

        if (!is_array($turnOrder) || empty($turnOrder)) {
            // Fallback por si acaso
            $turnOrder = Redis::smembers("room:{$roomId}:players");
        }

        $seats = [];

        foreach ($turnOrder as $playerId) {
            // Consultar la conectividad y vitalidad
            $seats[(int) $playerId] = Redis::hgetall("room:{$roomId}:player:{$playerId}:info");
        }

        return $this->activeSeats($seats);
    }

    /**
     * De los asientos (id => datos del jugador, en orden), los que ocupan espacio en la mesa.
     */
    public function activeSeats(array $seats): array
    {
        $activePlayers = [];

        foreach ($seats as $playerId => $pData) {
            $isOnline = CastHelper::toBool($pData['is_online'] ?? 1);
            $isDead   = CastHelper::toBool($pData['is_dead'] ?? 0);

            // Solo los vivos y conectados hacen de "muro"
            if ($isOnline && !$isDead) {
                $activePlayers[] = (int) $playerId;
            }
        }

        return $activePlayers;
    }

    /**
     * Calcula la distancia circular más corta entre dos jugadores.
     */
    public function getDistance(string $roomId, int $playerAId, int $playerBId): int
    {
        if ($playerAId === $playerBId) {
            return 0;
        }

        // Sumar el bonus de "lejanía" que tenga el objetivo
        $hasDistance = CastHelper::toBool(
            Redis::hget("room:{$roomId}:player:{$playerBId}:perks", 'has_distance') ?? 0
        );

        return $this->distanceBetween(
            $this->getActivePlayersInOrder($roomId),
            $playerAId,
            $playerBId,
            $hasDistance
        );
    }

    /**
     * Distancia entre dos jugadores con los asientos activos ya leídos.
     */
    public function distanceBetween(array $activePlayers, int $playerAId, int $playerBId, bool $targetHasDistance): int
    {
        if ($playerAId === $playerBId) {
            return 0;
        }

        $indexA = array_search($playerAId, $activePlayers);
        $indexB = array_search($playerBId, $activePlayers);

        if ($indexA === false || $indexB === false) {
            return 999;
        }

        $n    = count($activePlayers);
        $diff = abs($indexA - $indexB);

        // Calcular la distancia física base
        $baseDistance = min($diff, $n - $diff);

        return $baseDistance + ($targetHasDistance ? 1 : 0);
    }

    public function getPlayerRange(string $roomId, int $playerId): int
    {
        $playerPerksKey = "room:{$roomId}:player:{$playerId}:perks";

        $bonus = (int) (
            Redis::hget($playerPerksKey, 'vision_bonus') ?? 0
        );

        return 1 + $bonus;
    }
}
