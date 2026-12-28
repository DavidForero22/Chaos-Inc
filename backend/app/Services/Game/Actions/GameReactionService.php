<?php
// app/Services/Game/Actions/GameReactionService.php

namespace App\Services\Game\Actions;

use App\Events\RoomStateUpdated;
use App\Support\AttackScene;
use App\Support\GameLog;
use App\Exceptions\GameException;
use App\Services\Game\Engine\AchievementTracker;
use App\Services\Game\Engine\CombatService;
use App\Services\Game\Engine\PlayerHandService;
use App\Services\Game\Engine\TurnService;
use Illuminate\Support\Facades\Redis;

class GameReactionService
{
    public function __construct(
        protected CombatService $combatService,
        protected PlayerHandService $handService,
    ) {}

    public function reactToAttack(string $roomId, int $playerId, string $reaction, ?string $cardId = null): void
    {
        $pendingKey = "room:{$roomId}:pending_attack";

        if (!Redis::exists($pendingKey)) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.no_hay_ningun_ataque'),
                422
            );
        }

        $pending = Redis::hgetall($pendingKey);

        if ((string) ($pending['target'] ?? '') !== (string) $playerId) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.no_eres_objetivo_este'),
                403
            );
        }

        $playerName = Redis::hget(
            "room:{$roomId}:player:{$playerId}:info",
            'username'
        ) ?? "Player {$playerId}";

        $attackerId = (int) ($pending['attacker'] ?? 0);

        $attackerName = Redis::hget(
            "room:{$roomId}:player:{$attackerId}:info",
            'username'
        ) ?? "Player {$attackerId}";

        if ($reaction === 'dodge') {
            if (!$cardId) {
                throw new GameException(
                    GameException::CARD_NOT_IN_HAND,
                    __('game.no_ha_indicado_carta'),
                    422
                );
            }

            $this->handService->useDodge($roomId, $playerId, $cardId);

            Redis::del($pendingKey);

            $this->recordDodge($roomId, $playerId);
        } elseif ($reaction === 'accept') {
            app(CombatService::class)->applyDamageAndCheck(
                $roomId,
                $attackerId,
                $playerId
            );

            Redis::del($pendingKey);
        } else {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.reaccion_no_valida'),
                422
            );
        }

        $log = [GameLog::line($reaction === 'dodge' ? 'dodged' : 'took_damage', [
            'player'   => $playerName,
            'attacker' => $attackerName,
        ])];

        app(TurnService::class)->resumeTurnTimer($roomId);

        event(new RoomStateUpdated($roomId, $log, scene: AttackScene::of($roomId, $attackerId, [
            $playerId => $reaction === 'dodge' ? AttackScene::DODGED : AttackScene::HIT,
        ])));
    }

    public function resolveLuckChallenge(string $roomId, int $playerId, string $chosenColor): bool
    {
        $challengeKey = "room:{$roomId}:luck_challenge:{$playerId}";

        $challengeDataStr = Redis::get($challengeKey);

        if (!$challengeDataStr) {
            throw new \Exception(__('game.no_hay_ningun_desafio'));
        }

        $challengeData = json_decode($challengeDataStr, true);

        // Extraer solo el color correcto
        $correctColor = $challengeData['correct_color'] ?? null;

        $isSuccess = ($chosenColor === $correctColor);

        Redis::del($challengeKey);

        $playerName = Redis::hget(
            "room:{$roomId}:player:{$playerId}:info",
            'username'
        ) ?? "Player {$playerId}";

        if ($isSuccess) {
            app(TurnService::class)->resumeTurnTimer($roomId);

            event(new RoomStateUpdated($roomId, [GameLog::line('challenge_success', ['player' => $playerName])]));

            return true;
        }

        // Falló
        app(AchievementTracker::class)->turnLost($roomId, $playerId);
        app(TurnService::class)->advanceTurn($roomId);

        event(new RoomStateUpdated($roomId, [GameLog::line('challenge_fail', ['player' => $playerName])]));

        return false;
    }

    public function reactToMultiAttack(string $roomId, int $playerId, string $reaction, ?string $cardId = null): void
    {
        $pendingKey = "room:{$roomId}:pending_multi_attack";

        if (!Redis::exists($pendingKey)) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.no_hay_ningun_ataque_multiple'),
                422
            );
        }

        $pending = json_decode(Redis::get($pendingKey), true);

        $targets = array_map('intval', $pending['targets'] ?? []);

        if (!in_array($playerId, $targets)) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.no_eres_objetivo_este_ataque'),
                403
            );
        }

        $playerName = Redis::hget(
            "room:{$roomId}:player:{$playerId}:info",
            'username'
        ) ?? "Player {$playerId}";

        $attackerId = (int) ($pending['attacker'] ?? 0);

        $attackerName = Redis::hget(
            "room:{$roomId}:player:{$attackerId}:info",
            'username'
        ) ?? "Player {$attackerId}";

        if ($reaction === 'dodge') {
            if (!$cardId) {
                throw new GameException(
                    GameException::CARD_NOT_IN_HAND,
                    __('game.no_ha_indicado_carta'),
                    422
                );
            }

            $this->handService->useDodge($roomId, $playerId, $cardId);

            $pending['dodgers'][] = $playerId;

            $this->recordDodge($roomId, $playerId);
        } elseif ($reaction === 'accept') {
            $this->combatService->applyDamageAndCheck(
                $roomId,
                $attackerId,
                $playerId,
                massAttack: true
            );
        } else {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.reaccion_no_valida'),
                422
            );
        }

        $pending['targets'] = array_values(array_filter(
            $pending['targets'],
            fn($t) => (string) $t !== (string) $playerId
        ));

        $scene = AttackScene::of($roomId, $attackerId, [
            $playerId => $reaction === 'dodge' ? AttackScene::DODGED : AttackScene::HIT,
        ], massAttack: true);

        if (empty($pending['targets'])) {
            Redis::del($pendingKey);

            app(AchievementTracker::class)->massAttackResolved(
                $roomId,
                $attackerId,
                count($pending['dodgers'] ?? []) + count($pending['shielders'] ?? [])
            );

            $allTargets = Redis::smembers("room:{$roomId}:players");

            $attackedIds = array_filter(
                $allTargets,
                fn($p) => (string) $p !== (string) $attackerId
            );

            $attackedNames = [];

            foreach ($attackedIds as $targetId) {
                $attackedNames[] = Redis::hget(
                    "room:{$roomId}:player:{$targetId}:info",
                    'username'
                ) ?? "Player {$targetId}";
            }

            // Narrativa masiva pura
            $log = [GameLog::line('attacked_all', [
                'attacker' => $attackerName,
                'targets'  => $attackedNames,
            ])];

            if (!empty($pending['dodgers'])) {
                $dodgerNames = [];

                foreach ($pending['dodgers'] as $dodgerId) {
                    $dodgerNames[] = Redis::hget(
                        "room:{$roomId}:player:{$dodgerId}:info",
                        'username'
                    ) ?? "Player {$dodgerId}";
                }

                $log[] = GameLog::line('multi_dodged', ['dodgers' => $dodgerNames]);
            }

            if (!empty($pending['shielders'])) {
                $shielderNames = [];

                foreach ($pending['shielders'] as $shielderId) {
                    $shielderNames[] = Redis::hget(
                        "room:{$roomId}:player:{$shielderId}:info",
                        'username'
                    ) ?? "Player {$shielderId}";
                }

                $log[] = GameLog::line('shields_broken', ['shielders' => $shielderNames]);
            }

            app(TurnService::class)->resumeTurnTimer($roomId);

            event(new RoomStateUpdated($roomId, $log, scene: $scene));
        } else {
            Redis::set($pendingKey, json_encode($pending));

            event(new RoomStateUpdated($roomId, scene: $scene));
        }
    }

    private function recordDodge(string $roomId, int $playerId): void
    {
        $statsKey = "room:{$roomId}:player:{$playerId}:stats";

        Redis::hincrby($statsKey, 'dodged_attacks', 1);
        Redis::hset($statsKey, 'dodged_or_defended', 1);

        // La Evasión también cuenta como carta jugada
        Redis::hincrby($statsKey, 'cards_played', 1);
        Redis::hincrby("room:{$roomId}:player:{$playerId}:card_usage", 'card_3', 1);
    }

    public function resolveSabotage(string $roomId, int $playerId, string $cardId): void
    {
        $pendingSabotageTarget = Redis::get(
            "room:{$roomId}:pending_sabotage"
        );

        if (
            !$pendingSabotageTarget ||
            (string) $pendingSabotageTarget !== (string) $playerId
        ) {
            throw new GameException(
                GameException::INVALID_ACTION,
                __('game.no_eres_objetivo_ningun'),
                403
            );
        }

        $this->handService->findAndRemoveCard(
            $roomId,
            $playerId,
            $cardId
        );

        $playerTurnStateKey = "room:{$roomId}:player:{$playerId}:turn_state";

        Redis::hset($playerTurnStateKey, 'must_discard', 0);

        Redis::del("room:{$roomId}:pending_sabotage");

        // El descarte solo cuenta para quien saboteó si todavía es su turno
        $saboteurId = (int) Redis::hget($playerTurnStateKey, 'sabotaged_by');

        if ($saboteurId && (int) Redis::hget("room:{$roomId}:state", 'current_turn_player_id') === $saboteurId) {
            app(AchievementTracker::class)->cardsTaken($roomId, $saboteurId, $playerId);
        }

        app(TurnService::class)->resumeTurnTimer($roomId);

        event(new RoomStateUpdated($roomId));
    }
}
