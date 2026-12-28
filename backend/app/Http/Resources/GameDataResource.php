<?php
// app/Http/Resources/GameDataResource.php

namespace App\Http\Resources;

use App\Services\Game\Engine\CombatService;
use App\Services\Game\Status\GameFinalizationService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Support\CastHelper;
use App\Support\CharacterLook;
use App\Support\LiveGameHelper;
use App\Support\RoomSnapshot;

class GameDataResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $roomId       = $this['roomId'];
        $myPlayerId   = (string) $this['myPlayerId'];

        $snapshot  = $this['snapshot'] ?? RoomSnapshot::load($roomId);
        $roomInfo  = $snapshot->info;
        $roomState = $snapshot->state;

        $opponents = [];
        $hasActingBoss = false;
        $playerInLuckChallenge = null;

        $finalizationService = app(GameFinalizationService::class);
        $combatService       = app(CombatService::class);

        $isEffectivelyOver = $finalizationService->onlyOneSideOnline($snapshot->playersInRoom());
        $activePlayers = $combatService->activeSeats($snapshot->seats());
        $myRange = 1 + (int) ($snapshot->player($myPlayerId)['perks']['vision_bonus'] ?? 0);

        // Los roles son secretos mientras se juega: solo se destapan al terminar
        $isGameOver  = CastHelper::toBool($roomState['game_over'] ?? 0);
        $revealRoles = $isGameOver || ($roomInfo['is_debug'] ?? '0') === '1';

        foreach ($snapshot->rivalsBySeat($myPlayerId) as $playerId) {

            $player = $snapshot->player($playerId);
            $pInfo  = $player['info'];
            $pPerks = $player['perks'];
            $pHand  = $player['cards'];

            if (CastHelper::toBool($pInfo['acting_boss'] ?? 0)) {
                $hasActingBoss = true;
            }

            // Reto de suerte
            if ($player['in_luck_challenge']) {
                $playerInLuckChallenge = $playerId;
            }

            $distance = $combatService->distanceBetween(
                $activePlayers,
                (int) $myPlayerId,
                (int) $playerId,
                CastHelper::toBool($pPerks['has_distance'] ?? 0)
            );

            $opponents[] = [
                'id'          => $playerId,
                'name'        => $pInfo['username'],
                'look'        => CharacterLook::decode($pInfo['look'] ?? null),
                'user_id'     => isset($pInfo['user_id']) && $pInfo['user_id'] !== '' ? (int) $pInfo['user_id'] : null,
                'is_guest'    => CastHelper::toBool($pInfo['is_guest'] ?? 0),

                // :info
                'stress'      => (int) ($pInfo['stress'] ?? 0),
                'is_dead'     => CastHelper::toBool($pInfo['is_dead'] ?? 0),
                'killer_name' => $pInfo['killer_name'] ?? null,
                'role'        => (($pInfo['role'] ?? '') === 'boss')
                    ? 'boss'
                    : ($revealRoles ? ($pInfo['role'] ?? 'hidden') : 'hidden'),
                'is_online'   => CastHelper::toBool($pInfo['is_online'] ?? 1),

                // :hand
                'cards_count' => count($pHand),
                'distance'    => $distance,
                'is_in_range' => $distance <= $myRange,

                // Condiciones
                'conditions'  => [
                    'acting_boss' => CastHelper::toBool($pInfo['acting_boss'] ?? 0),
                    'is_blocked'  => CastHelper::toBool($pPerks['is_blocked'] ?? 0),
                ],

                // :perks
                'perks'       => [
                    'has_shield'   => CastHelper::toBool($pPerks['has_shield'] ?? 0),
                    'vision_range' => 1 + (int) ($pPerks['vision_bonus'] ?? 0),
                    'vision_bonus' => (int) ($pPerks['vision_bonus'] ?? 0),
                    'has_distance' => CastHelper::toBool($pPerks['has_distance'] ?? 0) ? 1 : 0,
                    'has_storage'  => CastHelper::toBool($pPerks['has_storage'] ?? 0),
                    'has_luck'     => CastHelper::toBool($pPerks['has_luck'] ?? 0),
                    'has_potato_launcher'   => CastHelper::toBool($pPerks['has_potato_launcher'] ?? 0),
                ],
            ];
        }

        // Ataques pendientes
        $pendingAttackTarget = $snapshot->pendingAttack['target'] ?? null;
        $pendingMultiAttackTargets = $snapshot->pendingMultiAttack['targets'] ?? [];

        $turnTimeout = (int) ($roomInfo['turn_timeout'] ?? 30);
        $turnExpiresAt = (int) ($roomState['turn_expires_at'] ?? 0);

        return [
            'current_turn'              => $roomState['current_turn_player_id'] ?? null,
            'opponents'                => $opponents,
            // Contra bots no hay reloj de turno ni experiencia
            'is_solo'                  => CastHelper::toBool($roomInfo['is_solo'] ?? 0),
            'game_over'                => $isGameOver,
            'winner_role'              => $roomState['winner_role'] ?? null,
            // Con qué, quién y a quién se ha dado el golpe que cierra la partida (AttackScene)
            'final_blow'               => $isGameOver ? json_decode($roomState['final_blow'] ?? 'null', true) : null,
            'round_number'             => (int) ($roomState['round_number'] ?? 0),
            'duration_seconds'         => $isGameOver
                ? LiveGameHelper::durationSeconds($roomState['started_at'] ?? null)
                : null,

            'deck_count'               => $snapshot->deckCount,

            'boss_disconnected'        => $snapshot->bossGrace,
            'acting_boss_disconnected' => $snapshot->actingBossGrace,
            'ending_soon'              => $snapshot->endingGrace,
            'has_acting_boss'          => $hasActingBoss,
            'effectively_over'         => $isEffectivelyOver,

            'pending_single_attack_target' => $pendingAttackTarget,
            'pending_multi_attack_targets'  => $pendingMultiAttackTargets,
            'player_in_luck_challenge'      => $playerInLuckChallenge,
            'player_pending_sabotage'       => $snapshot->pendingSabotage,

            'turn_timeout'             => $turnTimeout,
            'turn_expires_at'          => $turnExpiresAt,
            'turn_remaining'           => max(0, $turnExpiresAt - now('UTC')->timestamp),
        ];
    }
}
