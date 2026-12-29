<?php
// app/Services/Game/Status/GameFinalizationService.php

namespace App\Services\Game\Status;

use App\Events\GameFinalized;
use App\Events\RoomStateUpdated;
use App\Jobs\CheckVictoryJob;
use App\Jobs\CleanupRoomJob;
use App\Models\User;
use App\Models\UserDiscoveredCard;
use App\Services\Admin\GameService;
use App\Services\Game\Engine\AchievementService;
use App\Services\Game\Engine\CoinService;
use App\Services\Game\Engine\ExperienceService;
use App\Services\Game\Engine\TurnService;
use App\Services\Lobby\RoomInviteService;
use App\Support\CastHelper;
use App\Support\LiveGameHelper;
use App\Support\RoomLogger;
use App\Support\SoloRoom;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Redis;

class GameFinalizationService
{
    public function __construct(
        protected GameService $gameService,
        protected AchievementService $achievementService,
        private readonly ExperienceService $experienceService,
        private readonly CoinService $coinService,
        private readonly RoomInviteService $invites,
    ) {}

    public function finalize(string $roomId): void
    {
        $roomStateKey = "room:{$roomId}:state";

        // Una partida se cierra una sola vez: ni registro ni experiencia duplicados
        if (!Redis::hsetnx($roomStateKey, 'finalized', 1)) {
            return;
        }

        // Si no hay jugadores conectados, borrar la sala al instante y no guardar datos. Con bots se guarda
        // igual: la partida puede acabar cuando las personas ya se han ido eliminadas (DisconnectionService)
        if (!SoloRoom::hasBots($roomId) && !$this->isAnyoneConnected($roomId)) {
            $cleanupToken = uniqid('cleanup_', true);
            Redis::hset($roomStateKey, 'cleanup_token', $cleanupToken);
            CleanupRoomJob::dispatch($roomId, $cleanupToken);

            return;
        }

        // Logica de victoria normal
        $roomState    = Redis::hgetall($roomStateKey);
        $playerIds    = Redis::smembers("room:{$roomId}:players");

        $winnerRole        = $roomState['winner_role'] ?? null;
        $byAbandonment     = ($roomState['won_by_abandonment'] ?? '0') === '1';
        $totalRounds       = (int) ($roomState['round_number'] ?? 0);
        $totalEliminations = 0;
        $seconds           = LiveGameHelper::durationSeconds($roomState['started_at'] ?? null);
        $startedAt         = now()->subSeconds($seconds ?? 0)->startOfSecond();

        $winningRoles = match ($winnerRole) {
            'boss'   => ['boss', 'secretary'],
            'union'  => ['union'],
            'intern' => ['intern'],
            default  => [],
        };

        $playersData   = [];

        foreach ($playerIds as $playerId) {
            $pInfo  = Redis::hgetall("room:{$roomId}:player:{$playerId}:info");
            $isDead = (isset($pInfo['is_dead']) && $pInfo['is_dead'] == '1');
            $isOnline = CastHelper::toBool($pInfo['is_online'] ?? 1);

            // Si está desconectado y vivo, abandonó prematuramente
            // Saltar esta iteración para no guardar sus estadísticas ni contarle la partida
            if (!$isOnline && !$isDead) {
                continue;
            }

            $pStats = Redis::hgetall("room:{$roomId}:player:{$playerId}:stats");
            $cardUsage = Redis::hgetall("room:{$roomId}:player:{$playerId}:card_usage");

            // Limpiar el flag de inicialización que pusimos antes
            if (isset($cardUsage['initialized'])) {
                unset($cardUsage['initialized']);
            }

            $role  = $pInfo['role'] ?? 'intern';
            $maxHp = ($role === 'boss') ? 5 : 4;
            $currentStress = (int) ($pInfo['stress'] ?? 0);
            $remainingHp = $maxHp - $currentStress;
            $elims = (int) ($pStats['eliminations'] ?? 0);
            $totalEliminations += $elims;

            $isActingBoss = (isset($pInfo['acting_boss']) && $pInfo['acting_boss'] == '1');
            $effectiveRole = $isActingBoss ? 'boss' : $role;
            $isGuest = CastHelper::toBool($pInfo['is_guest'] ?? 1);
            $displayName = $pInfo['username'] ?? "Player_{$playerId}";
            $isBot = SoloRoom::isBotId($playerId);
            $userId = $isBot ? null : ($pInfo['user_id'] ?? $playerId);

            $playersData[] = [
                'player_id'       => $playerId,
                'user_id'         => $userId,
                'is_guest'        => $isGuest,
                'is_bot'          => $isBot,
                'display_name'    => $displayName,
                'has_won'      => in_array($effectiveRole, $winningRoles),
                'role'            => $role,
                'is_dead'         => $isDead,
                'acting_boss'     => $isActingBoss,
                'damage_dealt'    => (int) ($pStats['damage_dealt'] ?? 0),
                'damage_received' => (int) ($pStats['damage_received'] ?? 0),
                'healing_done'    => (int) ($pStats['healing_done'] ?? 0),
                'cards_played'    => (int) ($pStats['cards_played'] ?? 0),
                'passives_played' => (int) ($pStats['passives_played'] ?? 0),
                'eliminations'    => $elims,
                'dodged_attacks'  => (int) ($pStats['dodged_attacks'] ?? 0),
                'cards_stolen'    => (int) ($pStats['cards_stolen']   ?? 0),
                'card_details'    => $cardUsage,
                'dodged_or_defended'     => (int) ($pStats['dodged_or_defended'] ?? 0),
                'remaining_hp'    => $remainingHp,
                'is_online'       => $isOnline,
                'by_abandonment'  => $byAbandonment,
                'boss_healing_done' => (int) ($pStats['boss_healing'] ?? 0),
                // Marcas de AchievementTracker
                'feats'           => $pStats,
            ];
        }

        // Resolver MVP antes del segundo bucle para no iterar $playersData dos veces
        $mvpPlayerId = $this->experienceService->resolveMvp($playersData);


        // EVALUAR LOGROS
        $totalPlayers = count($playerIds);
        $achievementsUnlocked = $this->achievementService->evaluateEndGameAchievements($playersData, $totalPlayers);

        // Guardar siempre — aunque todos sean invitados
        $this->gameService->createGame([
            'winner_role'        => $winnerRole,
            'total_rounds'       => $totalRounds,
            'total_eliminations' => $totalEliminations,
            'duration_seconds'   => $seconds,
            'players'            => $playersData,
        ]);

        // ---- Persistir nuevos descubrimientos y guardar experiencia ----
        $share = ExperienceService::shareFor(SoloRoom::countPeople($playerIds));
        $xpSummaries = [];

        foreach ($playersData as $player) {
            if ($player['is_bot']) {
                continue;
            }

            $playerId = $player['player_id'];
            $xpSummaries[$playerId] = $this->experienceService->processPlayer($player, $mvpPlayerId, $share);

            $pInfo = Redis::hgetall("room:{$roomId}:player:{$playerId}:info");
            $isGuest = CastHelper::toBool($pInfo['is_guest'] ?? 1);
            if ($isGuest) {
                continue; // Los invitados no guardan progreso
            }
            $userId = $pInfo['user_id'] ?? null;
            if (!$userId) continue;

            $this->saveDiscoveries($roomId, $playerId);
        }

        // Cartas descubiertas y nivel: lo de esta partida ya está guardado
        $registered = array_filter($playersData, fn($p) => !$p['is_guest'] && !empty($p['user_id']));
        foreach ($registered as $player) {
            $user = User::find($player['user_id']);
            if (!$user) continue;

            foreach ($this->achievementService->evaluateProgressAchievements($user) as $achievementId) {
                $achievementsUnlocked[] = ['playerId' => $player['player_id'], 'achievementId' => $achievementId];
            }

            // La nómina va la última, con los logros y el nivel de esta partida. Los invitados no tienen canal privado
            $coins = $this->coinService->payMatch($user, $player, $player['player_id'] === $mvpPlayerId, $share, $seconds, $startedAt);
            event(new GameFinalized((int) $user->id, $xpSummaries[$player['player_id']], $coins));
        }

        event(new RoomStateUpdated($roomId, null, null, $achievementsUnlocked));
        $this->scheduleCleanup($roomId);
    }

    /** Si queda alguien en el canal de la sala. Si Reverb falla, se da por hecho que no */
    private function isAnyoneConnected(string $roomId): bool
    {
        $pusher = Broadcast::driver()->getPusher();

        try {
            return !empty($pusher->get_users_info("presence-room.{$roomId}")->users);
        } catch (\Exception) {
            return false;
        }
    }

    /** Las cartas que el jugador ha visto por primera vez. Los invitados y los bots no guardan progreso */
    private function saveDiscoveries(string $roomId, string $playerId): void
    {
        $info = Redis::hgetall("room:{$roomId}:player:{$playerId}:info");

        if (CastHelper::toBool($info['is_guest'] ?? 1) || empty($info['user_id'])) {
            return;
        }

        $discoveries = array_map(fn($cardId) => [
            'user_id'       => $info['user_id'],
            'card_id'       => (int) $cardId,
            'discovered_at' => now(),
        ], Redis::smembers("room:{$roomId}:player:{$playerId}:new_cards"));

        if ($discoveries) {
            // Usar insertOrIgnore para evitar duplicados (por si acaso)
            UserDiscoveredCard::insertOrIgnore($discoveries);
        }
    }

    /** Deja la sala 10 segundos más, para que todos vean el resultado */
    private function scheduleCleanup(string $roomId): void
    {
        $cleanupToken = uniqid('cleanup_', true);
        Redis::hset("room:{$roomId}:state", 'cleanup_token', $cleanupToken);

        CleanupRoomJob::dispatch($roomId, $cleanupToken)->delay(now('UTC')->addSeconds(10));
    }

    public function cancelAndCleanup(string $roomId): void
    {
        $roomStateKey = "room:{$roomId}:state";

        if (Redis::hget($roomStateKey, 'game_over') == 1) {
            return;
        }

        // Obtener datos de los jugadores (necesarios para guardar la partida cancelada)
        $playerIds = Redis::smembers("room:{$roomId}:players");
        $roundNumber = (int) Redis::hget($roomStateKey, 'round_number') ?: 1;
        $playersData = [];

        foreach ($playerIds as $playerId) {
            $pInfo = Redis::hgetall("room:{$roomId}:player:{$playerId}:info");
            $isGuest = CastHelper::toBool($pInfo['is_guest'] ?? 1);
            $isDead = CastHelper::toBool($pInfo['is_dead'] ?? 0);
            $displayName = $pInfo['username'] ?? "Player_{$playerId}";
            $isBot = SoloRoom::isBotId($playerId);
            $userId = $pInfo['user_id'] ?? null;
            $role = $pInfo['role'] ?? 'intern';

            $playersData[] = [
                'user_id'      => $userId,
                'is_guest'     => $isGuest,
                'is_bot'       => $isBot,
                'display_name' => $displayName,
                'role'         => $role,
                'is_dead'      => $isDead,
            ];
        }

        // Guardar la partida cancelada
        $this->gameService->createCanceledGame(
            $playersData,
            $roundNumber,
            LiveGameHelper::durationSeconds(Redis::hget($roomStateKey, 'started_at')),
        );

        // Marcar estado para que el /sync no falle
        Redis::hset($roomStateKey, 'game_over', 1);
        Redis::hset($roomStateKey, 'winner_role', 'canceled');

        // Notificar al frontend
        event(new RoomStateUpdated($roomId));

        $this->scheduleCleanup($roomId);

        RoomLogger::info($roomId, "GameFinalizationService.php::cancelAndCleanup: Partida marcada como cancelada. Limpieza programada en 10s.");
    }

    public function destroyRoom(string $roomId): void
    {
        // Borrar las relaciones jugador - sala
        $playerIds = Redis::smembers("room:{$roomId}:players");
        foreach ($playerIds as $playerId) {
            // Puede haber salido y estar ya en otra
            if (Redis::get("player:{$playerId}:room") === $roomId) {
                Redis::del("player:{$playerId}:room");
            }
        }

        $this->invites->forget($roomId);

        // Buscar todas las llaves de la sala
        $allRoomKeys = \App\Support\RoomKeys::matching("room:{$roomId}*");

        if (!empty($allRoomKeys)) {
            Redis::del($allRoomKeys);
            RoomLogger::info($roomId, "GameFinalizationService.php: Se han borrado " . count($allRoomKeys) . " llaves.");
        }

        // Limpieza de metadatos globales
        Redis::srem("active_rooms", $roomId);
        event(new \App\Events\RoomListUpdated($roomId));
    }

    public function checkDisconnectionVictory(string $roomId): bool
    {
        $roomStateKey = "room:{$roomId}:state";

        if (
            !Redis::exists($roomStateKey) ||
            Redis::hget($roomStateKey, 'game_over') === '1'
        ) {
            return false;
        }

        // Si el jefe se acaba de ir, no evaluar la victoria hasta que se resuelva su cargo
        if (
            Redis::exists("room:{$roomId}:boss_grace_period") ||
            Redis::exists("room:{$roomId}:acting_boss_grace_period")
        ) {
            RoomLogger::info($roomId, "GameFinalizationService.php: Ignorando victoria, esperando herencia de jefe.");
            return false;
        }

        // Si ya hay una ending grace period activa, no relanzar
        if (Redis::exists("room:{$roomId}:ending_grace_period")) {
            return false;
        }

        if ($this->resolveDisconnectionWinner($roomId) === null) {
            RoomLogger::info($roomId, "GameFinalizationService.php::checkDisconnectionVictory: Comprobación de victoria hecha. Todavía no ganó nadie.");
            return false;
        }

        $jobToken = uniqid();
        Redis::set("room:{$roomId}:ending_grace_period", $jobToken);
        app(TurnService::class)->pauseTurnTimer($roomId);

        CheckVictoryJob::dispatch($roomId, $jobToken)->delay(now('UTC')->addSeconds(12));

        event(new RoomStateUpdated($roomId));
        RoomLogger::info($roomId, "GameFinalizationService.php::checkDisconnectionVictory: Condición de victoria detectada, esperando 12s...");
        return true;
    }

    /**
     * Bando ganador según los jugadores vivos y conectados, o null si la partida puede continuar.
     */
    public function resolveDisconnectionWinner(string $roomId): ?string
    {
        $onlineRoles = [];

        foreach (Redis::smembers("room:{$roomId}:players") as $playerId) {
            $pInfo    = Redis::hgetall("room:{$roomId}:player:{$playerId}:info");

            $isOnline = ($pInfo['is_online'] ?? '1') !== '0';
            $isDead   = CastHelper::toBool($pInfo['is_dead'] ?? 0);

            if ($isOnline && !$isDead) {
                $onlineRoles[] = ($pInfo['acting_boss'] ?? '0') === '1' ? 'boss' : ($pInfo['role'] ?? '');
            }
        }

        $hasUnion    = in_array('union', $onlineRoles);
        $hasIntern   = in_array('intern', $onlineRoles);
        $hasBossSide = in_array('boss', $onlineRoles) || in_array('secretary', $onlineRoles);

        if ($hasUnion && !$hasBossSide) {
            return 'union';
        }

        if ($hasBossSide && !$hasUnion && !$hasIntern) {
            return 'boss';
        }

        // Un único superviviente: en este punto solo puede ser uno de estos casos
        if (count($onlineRoles) === 1) {
            return match ($onlineRoles[0]) {
                'intern' => 'intern',
                'union' => 'union',
                default => 'boss',
            };
        }

        return null;
    }

    public function finalizeVictory(string $roomId, string $winnerRole, bool $isDisconnection = false): void
    {
        $roomStateKey = "room:{$roomId}:state";

        // Con la partida ya cerrada, el ganador no se cambia
        if (Redis::hget($roomStateKey, 'game_over') == 1) {
            return;
        }
        $roundNumber  = (int) Redis::hget($roomStateKey, 'round_number');

        // Gana SI NO fue por desconexión, O SI fue por desconexión pero ya pasó la ronda 3
        if (!$isDisconnection || $roundNumber >= 3) {
            Redis::hset($roomStateKey, 'game_over', 1);
            Redis::hset($roomStateKey, 'winner_role', $winnerRole);
            Redis::hset($roomStateKey, 'won_by_abandonment', $isDisconnection ? 1 : 0);

            // Si la cierra un golpe, cada navegador lo enseña antes del resultado
            $lastBlow = Redis::hget($roomStateKey, 'last_blow');
            if (!$isDisconnection && $lastBlow) {
                Redis::hset($roomStateKey, 'final_blow', $lastBlow);
            }

            event(new RoomStateUpdated($roomId));

            $this->finalize($roomId);

            $cause = $isDisconnection ? "abandono del rival (Ronda $roundNumber)" : "combate";
            RoomLogger::info($roomId, "GameFinalizationService.php::finalizeVictory: Victoria confirmada para {$winnerRole} por {$cause}.");
        } else {
            RoomLogger::info($roomId, "GameFinalizationService.php::finalizeVictory: Rondas insuficientes para ganar por desconexión ({$roundNumber}). Cancelando victoria.");
            $this->cancelAndCleanup($roomId);
        }
    }

    public function isGameEffectivelyOver(string $roomId): bool
    {
        return $this->onlyOneSideOnline(array_map(
            fn($playerId) => Redis::hgetall("room:{$roomId}:player:{$playerId}:info"),
            Redis::smembers("room:{$roomId}:players")
        ));
    }

    /**
     * Lo mismo que isGameEffectivelyOver, con los datos de los jugadores ya leídos.
     */
    public function onlyOneSideOnline(array $playersInfo): bool
    {
        $onlineRoles = [];

        foreach ($playersInfo as $pInfo) {
            $isOnline = ($pInfo['is_online'] ?? '1') !== '0';
            $isDead = filter_var($pInfo['is_dead'] ?? false, FILTER_VALIDATE_BOOLEAN);

            if ($isOnline && !$isDead) {
                // Consideramos al acting_boss como boss para la lógica de bandos
                $role = ($pInfo['acting_boss'] ?? '0') === '1' ? 'boss' : ($pInfo['role'] ?? '');
                $onlineRoles[] = $role;
            }
        }

        $hasUnion = in_array('union', $onlineRoles);
        $hasIntern = in_array('intern', $onlineRoles);
        $hasBossSide = in_array('boss', $onlineRoles) || in_array('secretary', $onlineRoles);

        // Si solo queda un bando online, la partida está "en suspenso"
        return count($onlineRoles) <= 1 ||
            (!$hasUnion && !$hasIntern && $hasBossSide) ||
            (!$hasBossSide && $hasUnion);
    }

    /**
     * Verifica si hay condiciones de victoria y finaliza la partida si es el caso.
     */
    public function checkAndFinalizeVictory(string $roomId): bool
    {
        $winnerRole = $this->resolveCombatWinner($roomId);

        if ($winnerRole) {
            $this->finalizeVictory($roomId, $winnerRole, false);
            return true;
        }

        return false;
    }

    /**
     * Bando ganador tras las eliminaciones en combate, o null si la partida continúa.
     */
    public function resolveCombatWinner(string $roomId): ?string
    {
        $rolesAlive = ['boss' => false, 'secretary' => false, 'intern' => false, 'union' => false];

        foreach (Redis::smembers("room:{$roomId}:players") as $playerId) {
            $info = Redis::hgetall("room:{$roomId}:player:{$playerId}:info");

            $isDead   = CastHelper::toBool($info['is_dead'] ?? 0);
            $isOnline = ($info['is_online'] ?? '1') !== '0';
            $role     = $info['role'] ?? 'none';
            $actingBoss = ($info['acting_boss'] ?? '0') === '1';

            // Ignorar jugadores muertos u offline
            if ($isDead || !$isOnline || $role === 'none') {
                continue;
            }

            // Si es acting_boss, cuenta como boss
            $effectiveRole = $actingBoss ? 'boss' : $role;
            $rolesAlive[$effectiveRole] = true;
        }

        $winnerRole = null;

        // El Secretario gana con el Jefe: no hace falta que haya sido eliminado
        if ($rolesAlive['boss'] && !$rolesAlive['intern'] && !$rolesAlive['union']) {
            $winnerRole = 'boss';
        } elseif (!$rolesAlive['boss'] && $rolesAlive['union']) {
            $winnerRole = 'union';
        } elseif (!$rolesAlive['boss'] && !$rolesAlive['union'] && $rolesAlive['intern']) {
            $winnerRole = 'intern';
        }

        // El jefe aún puede volver: se decide cuando vuelva o cuando acabe su margen
        if ($winnerRole && $this->isBossReturning($roomId)) {
            Redis::hset("room:{$roomId}:state", 'victory_on_hold', 1);
            return null;
        }

        return $winnerRole;
    }

    /**
     * El jefe, o quien tenga su cargo, se ha desconectado vivo y no ha agotado el margen para volver.
     */
    private function isBossReturning(string $roomId): bool
    {
        $isAlive = fn($playerId) => !CastHelper::toBool(Redis::hget("room:{$roomId}:player:{$playerId}:info", 'is_dead') ?: 0);

        if (Redis::exists("room:{$roomId}:boss_grace_period")) {
            foreach (Redis::smembers("room:{$roomId}:players") as $playerId) {
                if (Redis::hget("room:{$roomId}:player:{$playerId}:info", 'role') === 'boss') {
                    return $isAlive($playerId);
                }
            }
        }

        return Redis::exists("room:{$roomId}:acting_boss_grace_period")
            && $isAlive(Redis::get("room:{$roomId}:acting_boss_grace_player"));
    }

    /**
     * Con el jefe de vuelta, resuelve la victoria que se dejó en espera. Devuelve true si la partida termina.
     */
    public function resolveVictoryOnHold(string $roomId): bool
    {
        return Redis::hdel("room:{$roomId}:state", 'victory_on_hold') > 0
            && $this->checkAndFinalizeVictory($roomId);
    }
}
