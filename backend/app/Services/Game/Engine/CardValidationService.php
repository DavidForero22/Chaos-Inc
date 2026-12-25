<?php
// app/Services/Game/Engine/CardValidationService.php

namespace App\Services\Game\Engine;

use App\Exceptions\GameException;
use App\Support\CardHelper;
use App\Support\CastHelper;
use Illuminate\Support\Facades\Redis;

class CardValidationService
{
    public function validateAttack(string $roomId, int $playerId, int $targetId): void
    {
        if ($playerId === $targetId) {
            throw new GameException(GameException::INVALID_TARGET, __('game.no_puedes_atacarte_ti'), 422);
        }

        $playerTurnStateKey = "room:{$roomId}:player:{$playerId}:turn_state";
        $alreadyAttacked = (int) (Redis::hget($playerTurnStateKey, 'single_attack_used_this_turn') ?? 0);

        // Verificar si tiene la pasiva caótica activa
        $hasChaoticPassive = Redis::hget("room:{$roomId}:player:{$playerId}:perks", 'has_potato_launcher') == 1;

        $distance = app(CombatService::class)->getDistance($roomId, $playerId, $targetId);
        $playerRange = app(CombatService::class)->getPlayerRange($roomId, $playerId);

        // PRIMER ATAQUE: rango normal, sin restricción adicional
        if ($alreadyAttacked === 0) {
            // Validación normal de rango
            if ($distance > $playerRange) {
                throw new GameException(
                    GameException::INVALID_TARGET,
                    __('game.objetivo_esta_demasiado_lejos', ['playerRange' => $playerRange]),
                    422
                );
            }
            return;
        }

        // ATAQUES ADICIONALES (ya atacó una vez)
        if ($alreadyAttacked >= 1 && !$hasChaoticPassive) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.ya_has_usado_carta'),
                422
            );
        }

        // Si tiene pasiva caótica y es un ataque adicional, solo puede atacar a distancia 1
        if ($hasChaoticPassive && $distance !== 1) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.caos_pasivo_solo_permite'),
                422
            );
        }
    }

    public function validateHeal(string $roomId, int $playerId): void
    {
        $playerInfoKey = "room:{$roomId}:player:{$playerId}:info";

        $currentStress = (int) (
            Redis::hget($playerInfoKey, 'stress') ?? 0
        );

        if ($currentStress <= 0) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.no_tienes_estres_curar'),
                422
            );
        }
    }

    public function validateSteal(string $roomId, int $playerId, int $targetId): void
    {
        if ($playerId === $targetId) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.no_puedes_robarte_ti'),
                422
            );
        }

        $targetHandKey = "room:{$roomId}:player:{$targetId}:hand";

        $targetCards = json_decode(
            Redis::get($targetHandKey) ?: '[]',
            true
        );

        if (!is_array($targetCards) || empty($targetCards)) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.objetivo_no_tiene_cartas'),
                422
            );
        }
    }

    public function validateShield(string $roomId, int $playerId, int $targetId): void
    {
        if ($playerId !== $targetId) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.escudo_solo_puede_aplicarse'),
                422
            );
        }

        $playerPerksKey = "room:{$roomId}:player:{$playerId}:perks";

        $alreadyHasShield = Redis::hget($playerPerksKey, 'has_shield') === '1';

        if ($alreadyHasShield) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.ya_tienes_escudo_activo'),
                422
            );
        }

        $this->checkPerkLimit($roomId, $playerId);
    }

    public function validateBlock(string $roomId, int $playerId, int $targetId): void
    {
        if ($playerId === $targetId) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.no_puedes_bloquearte_ti'),
                422
            );
        }

        $targetInfoKey  = "room:{$roomId}:player:{$targetId}:info";
        $targetPerksKey = "room:{$roomId}:player:{$targetId}:perks";

        $isDead = filter_var(
            Redis::hget($targetInfoKey, 'is_dead') ?? false,
            FILTER_VALIDATE_BOOLEAN
        );

        if ($isDead) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.no_puedes_bloquear_jugador'),
                422
            );
        }

        $isAlreadyBlocked = CastHelper::toBool(
            Redis::hget($targetPerksKey, 'is_blocked') ?? 0
        );

        if ($isAlreadyBlocked) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.este_jugador_ya_esta'),
                422
            );
        }
    }

    public function validateAttackAll(string $roomId, int $playerId): void
    {
        $playerTurnStateKey = "room:{$roomId}:player:{$playerId}:turn_state";

        $alreadyAttacked = (int) (
            Redis::hget($playerTurnStateKey, 'multi_attack_used_this_turn') ?? 0
        );

        if ($alreadyAttacked === 1) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.ya_has_usado_carta_ataque'),
                422
            );
        }
    }

    public function validateHealAll(string $roomId): void
    {
        $players = Redis::smembers("room:{$roomId}:players");

        $anyHasStress = false;

        foreach ($players as $playerId) {
            $pInfoKey = "room:{$roomId}:player:{$playerId}:info";

            $isDead = CastHelper::toBool(
                Redis::hget($pInfoKey, 'is_dead') ?? 0
            );

            $stress = (int) (
                Redis::hget($pInfoKey, 'stress') ?? 0
            );

            if (!$isDead && $stress > 0) {
                $anyHasStress = true;
                break;
            }
        }

        if (!$anyHasStress) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.ningun_jugador_tiene_estres'),
                422
            );
        }
    }

    public function validateSabotage(string $roomId, int $playerId, int $targetId): void
    {
        if ($playerId === $targetId) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.no_puedes_sabotearte_ti'),
                422
            );
        }

        $targetInfoKey = "room:{$roomId}:player:{$targetId}:info";
        $targetHandKey = "room:{$roomId}:player:{$targetId}:hand";

        $isDead = CastHelper::toBool(
            Redis::hget($targetInfoKey, 'is_dead') ?? 0
        );

        if ($isDead) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.no_puedes_sabotear_jugador'),
                422
            );
        }

        $isOnline = CastHelper::toBool(
            Redis::hget($targetInfoKey, 'is_online') ?? 1
        );

        if (!$isOnline) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.no_puedes_sabotear_jugador_desconectado'),
                422
            );
        }

        $targetCards = json_decode(
            Redis::get($targetHandKey) ?: '[]',
            true
        );

        if (!is_array($targetCards) || empty($targetCards)) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.objetivo_no_tiene_cartas_descartar'),
                422
            );
        }
    }

    public function validateVision(string $roomId, int $playerId): void
    {
        $currentBonus = (int) Redis::hget(
            "room:{$roomId}:player:{$playerId}:perks",
            'vision_bonus'
        );

        if ($currentBonus >= 2) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.ya_tienes_alcance_maximo'),
                422
            );
        }

        if ($currentBonus === 0) {
            $this->checkPerkLimit($roomId, $playerId);
        }
    }

    public function validateDistance(string $roomId, int $playerId, int $targetId): void
    {
        if ($playerId !== $targetId) {
            throw new GameException(
                GameException::INVALID_TARGET,
                __('game.solo_puedes_aplicarte_este'),
                422
            );
        }

        $hasDistance = (int) Redis::hget(
            "room:{$roomId}:player:{$playerId}:perks",
            'has_distance'
        );

        if ($hasDistance >= 1) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.escritorio_ya_esta_mas'),
                422
            );
        }

        $this->checkPerkLimit($roomId, $playerId);
    }

    public function validateClean(
        string $roomId,
        int $playerId,
        int $targetId,
        ?string $perkKey
    ): void {
        if ($playerId === $targetId) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.no_puedes_limpiarte_ti'),
                422
            );
        }

        if (!$perkKey) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.debes_especificar_equipamiento_quieres'),
                422
            );
        }

        $targetPerksKey = "room:{$roomId}:player:{$targetId}:perks";

        // Comprobar si el rival tiene ese equipamiento activo (> 0)
        $perkValue = (int) Redis::hget($targetPerksKey, $perkKey);

        if ($perkValue <= 0) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.jugador_objetivo_no_tiene'),
                422
            );
        }
    }

    public function validateStorage(string $roomId, int $playerId): void
    {
        $hasStorage = (int) Redis::hget(
            "room:{$roomId}:player:{$playerId}:perks",
            'has_storage'
        );

        if ($hasStorage >= 1) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.ya_tienes_carta_almacen'),
                422
            );
        }

        $this->checkPerkLimit($roomId, $playerId);
    }

    public function validateLuck(string $roomId, int $playerId): void
    {
        $hasLuck = (int) Redis::hget(
            "room:{$roomId}:player:{$playerId}:perks",
            'has_luck'
        );

        if ($hasLuck >= 1) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.ya_tienes_carta_suerte'),
                422
            );
        }

        $this->checkPerkLimit($roomId, $playerId);
    }

    private function checkPerkLimit(string $roomId, int $playerId): void
    {
        $playerPerksKey = "room:{$roomId}:player:{$playerId}:perks";

        $hasShield   = (int) Redis::hget($playerPerksKey, 'has_shield');
        $visionBonus = (int) Redis::hget($playerPerksKey, 'vision_bonus');
        $hasDistance = (int) Redis::hget($playerPerksKey, 'has_distance');
        $hasStorage  = (int) Redis::hget($playerPerksKey, 'has_storage');
        $hasLuck     = (int) Redis::hget($playerPerksKey, 'has_luck');
        $hasPotato   = (int) Redis::hget($playerPerksKey, 'has_potato_launcher');

        $slotsUsed = 0;

        if ($hasShield > 0) {
            $slotsUsed++;
        }

        if ($visionBonus > 0) {
            $slotsUsed++;
        }

        if ($hasDistance > 0) {
            $slotsUsed++;
        }

        if ($hasStorage > 0) {
            $slotsUsed++;
        }

        if ($hasLuck > 0) {
            $slotsUsed++;
        }

        if ($hasPotato > 0) {
            $slotsUsed++;
        }

        if ($slotsUsed >= 3) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.has_alcanzado_limite_3'),
                422
            );
        }
    }

    public function validateChaoticDraw(string $roomId, int $playerId, ?string $sacrificeCardId): void
    {
        CardHelper::checkSacrificeCardExists($roomId, $playerId, $sacrificeCardId);
    }

    public function validateChaoticPassive(string $roomId, int $playerId, ?string $sacrificeCardId): void
    {
        CardHelper::checkSacrificeCardExists($roomId, $playerId, $sacrificeCardId);
        // Asegurar que no tenga ya la pasiva caótica activa (para no acumular)
        $hasChaoticPassive = Redis::hget("room:{$roomId}:player:{$playerId}:perks", 'has_potato_launcher') == 1;
        if ($hasChaoticPassive) {
            throw new GameException(GameException::INVALID_ACTION, __('game.ya_tienes_activado_caos'), 422);
        }

        $this->checkPerkLimit($roomId, $playerId);
    }

    public function validateChaoticRevive(string $roomId, int $playerId, string $targetId, ?string $sacrificeCardId): void
    {
        CardHelper::checkSacrificeCardExists($roomId, $playerId, $sacrificeCardId);

        // Comprobar que el objetivo está muerto
        $targetInfo = Redis::hgetall("room:{$roomId}:player:{$targetId}:info");
        if (($targetInfo['is_dead'] ?? 0) != 1) {
            throw new GameException(GameException::INVALID_TARGET, __('game.jugador_objetivo_no_esta_muerto'), 422);
        }
        // No se puede revivir a sí mismo
        if ($targetId === $playerId) {
            throw new GameException(GameException::INVALID_TARGET, __('game.no_puedes_revivirte_ti'), 422);
        }
    }
}
