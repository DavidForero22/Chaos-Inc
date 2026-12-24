<?php
// app/Services/Game/AchievementService.php

namespace App\Services\Game\Engine;

use App\Models\GameUser;
use App\Models\User;
use App\Services\GalleryService;
use Illuminate\Support\Facades\DB;

class AchievementService
{
    /** Estrés que hay que quitar a Jefes, sumando partidas, para «Lamebotas con Dientes» */
    private const BODYGUARD_HEALING = 99;

    /** Cumpleaños del juego (mes-día): su primer commit es del 19 de febrero de 2026 */
    private const BIRTHDAY = '02-19';

    public function __construct(private readonly GalleryService $galleryService) {}

    /**
     * Concede un logro fuera de la partida. Devuelve true solo la primera vez, aunque
     * lleguen dos peticiones a la vez.
     */
    private function grant(User $user, string $achievementId): bool
    {
        if ($user->is_guest || in_array($achievementId, config('game.achievements.pending', []), true)) {
            return false;
        }

        $now = now();

        return DB::table('achievement_user')->insertOrIgnore([
            'user_id'        => $user->id,
            'achievement_id' => $achievementId,
            'unlocked_at'    => $now,
            'created_at'     => $now,
            'updated_at'     => $now,
        ]) > 0;
    }

    /**
     * Logros por conectarse. Devuelve los que acaba de conseguir.
     *
     * @return string[]
     */
    public function evaluateLoginAchievements(User $user): array
    {
        if (now('Europe/Madrid')->format('m-d') !== self::BIRTHDAY) {
            return [];
        }

        return $this->grant($user, 'ach_company_birthday') ? ['ach_company_birthday'] : [];
    }

    /**
     * Ratón de Biblioteca. Al terminar una partida hay que llamarlo cuando ya esté todo
     * guardado: las cartas jugadas se leen de la base de datos.
     *
     * @return string[]
     */
    public function evaluateCardAchievements(User $user): array
    {
        if ($user->is_guest || $user->achievements()->where('achievements.id', 'ach_library_rat')->exists()) {
            return [];
        }

        return $this->galleryService->hasPlayedEveryCard($user) && $this->grant($user, 'ach_library_rat')
            ? ['ach_library_rat']
            : [];
    }

    /**
     * Evalúa los logros de final de partida para todos los jugadores.
     */
    public function evaluateEndGameAchievements(array $playersData, int $totalPlayers): array
    {
        $achievementsUnlocked = [];

        // Contar cuántos sindicalistas vivos quedaron para el logro "Solo ante el Peligro"
        $aliveUnionistsCount = 0;
        foreach ($playersData as $p) {
            if ($p['role'] === 'union' && !$p['is_dead']) {
                $aliveUnionistsCount++;
            }
        }

        foreach ($playersData as $player) {
            // Ignorar a los invitados, no pueden tener logros
            if ($player['is_guest'] || empty($player['user_id'])) {
                continue;
            }

            $user = User::find($player['user_id']);
            if (!$user) continue;

            $achievementsToUnlock = [];

            // Solo evaluar si el jugador HA GANADO
            if ($player['has_won']) {
                $role = $player['role'];
                $isActingBoss = $player['acting_boss'] ?? false;

                // 1. Becaria (Si ganó y no fue ascendido a jefe)
                if ($role === 'intern' && !$isActingBoss) {
                    $achievementsToUnlock[] = 'ach_win_intern';
                }

                // 2. Secretario (Si ganó y no fue ascendido a jefe)
                if ($role === 'secretary' && !$isActingBoss) {
                    $achievementsToUnlock[] = 'ach_win_secretary';
                }

                // 3. Jefe original
                if ($role === 'boss') {
                    $achievementsToUnlock[] = 'ach_win_boss';
                }

                // 4. Sindicato
                if ($role === 'union') {
                    $achievementsToUnlock[] = 'ach_win_unionist';
                }

                // 5. Solo ante el peligro (Último sindicalista en partida llena)
                if ($role === 'union' && !$player['is_dead'] && $aliveUnionistsCount === 1 && $totalPlayers === 6) {
                    $achievementsToUnlock[] = 'ach_last_unionist';
                }

                // 6. Heredero del Poder (Becaria o Secretario que terminó como Jefe)
                if ($isActingBoss) {
                    $achievementsToUnlock[] = 'ach_inherited_boss';
                }

                // 7. Sin Bolsillos (Ganar sin equipar pasivas)
                if ((int)($player['passives_played'] ?? 0) === 0) {
                    $achievementsToUnlock[] = 'ach_no_passives';
                }

                // 8. Pecho de Hierro (Ganar sin esquivar ni bloquear con escudo)
                if ((int)($player['dodged_or_defended'] ?? 0) === 0) {
                    $achievementsToUnlock[] = 'ach_no_defense';
                }

                // 9. Invencible (Ganar con 1 HP restante)
                if ((int)($player['remaining_hp'] ?? 0) === 1) {
                    $achievementsToUnlock[] = 'ach_one_hp';
                }
            }

            $achievementsToUnlock = [
                ...$achievementsToUnlock,
                ...$this->featAchievements($player),
                ...$this->combatWinAchievements($player, $playersData, $totalPlayers),
                ...$this->careerAchievements($user, $player),
            ];

            // Los logros sin publicar no se conceden todavía
            $achievementsToUnlock = array_values(array_diff(
                $achievementsToUnlock,
                config('game.achievements.pending', [])
            ));

            // Desbloquear los logros en SQL (solo los nuevos)
            if (!empty($achievementsToUnlock)) {
                $alreadyUnlocked = $user->achievements()
                    ->whereIn('achievements.id', $achievementsToUnlock)
                    ->pluck('achievements.id')
                    ->all();

                $newUnlocks = array_values(array_diff($achievementsToUnlock, $alreadyUnlocked));

                if (!empty($newUnlocks)) {
                    $syncData = [];
                    foreach ($newUnlocks as $achId) {
                        $syncData[$achId] = ['unlocked_at' => now()];
                        $achievementsUnlocked[] = [
                            'playerId' => $player['player_id'],
                            'achievementId' => $achId,
                        ];
                    }

                    $user->achievements()->syncWithoutDetaching($syncData);
                }
            }
        }

        return $achievementsUnlocked;
    }

    /**
     * Hazañas de la partida, se gane o se pierda (las anota AchievementTracker).
     */
    private function featAchievements(array $player): array
    {
        $marks = [
            'open_bar'        => 'ach_open_bar',
            'grudge_settled'  => 'ach_grudge',
            'empty_desk'      => 'ach_empty_desk',
            'bathroom_layoff' => 'ach_bathroom_layoff',
            'group_raid'      => 'ach_group_raid',
            'failed_mass_attack' => 'ach_failed_mass_attack',
            'cake_lie'        => 'ach_cake_lie',
            'fired_by_boss'   => 'ach_fired_by_boss',
        ];

        $unlocked = array_values(array_filter(
            $marks,
            fn($mark) => $this->hasMark($player, $mark),
            ARRAY_FILTER_USE_KEY
        ));

        // BIG SHOT
        if ((int) ($player['eliminations'] ?? 0) >= 3) {
            $unlocked[] = 'ach_triple_kill';
        }

        // Moción de Censura: el golpe final al Jefe lo da un Sindicalista
        if ($player['role'] === 'union' && $this->hasMark($player, 'killed_boss')) {
            $unlocked[] = 'ach_no_confidence';
        }

        return $unlocked;
    }

    /**
     * Logros que exigen ganar en combate: una victoria por abandono del rival no vale.
     */
    private function combatWinAchievements(array $player, array $playersData, int $totalPlayers): array
    {
        if (!$player['has_won'] || ($player['by_abandonment'] ?? false)) {
            return [];
        }

        $role         = $player['role'];
        $eliminations = (int) ($player['eliminations'] ?? 0);
        $unlocked     = [];

        // Despido Improcedente
        if ($player['is_dead'] && $eliminations >= 1) {
            $unlocked[] = 'ach_ghost_hours';
        }

        // Rebelión en la empresa: mesa de 6 con los tres Sindicalistas en pie y conectados
        if ($role === 'union' && $totalPlayers === 6) {
            $standing = array_filter(
                $playersData,
                fn($p) => $p['role'] === 'union' && !$p['is_dead'] && ($p['is_online'] ?? true)
            );

            if (count($standing) === 3) {
                $unlocked[] = 'ach_collective_agreement';
            }
        }

        // Alta Voluntaria
        if ($this->hasMark($player, 'critical_reached') && (int) ($player['remaining_hp'] ?? 0) >= 3) {
            $unlocked[] = 'ach_burnout_back';
        }

        // Una de los Nuestros: la única eliminación es la del Jefe
        if ($role === 'intern' && !($player['acting_boss'] ?? false)
            && $this->hasMark($player, 'killed_boss') && $eliminations === 1) {
            $unlocked[] = 'ach_clean_hands';
        }

        // El Hombre que Vendió al Mundo: el Jefe original gana tras eliminar a su Secretario
        if ($role === 'boss' && $this->hasMark($player, 'sold_secretary')) {
            $unlocked[] = 'ach_sold_world';
        }

        // Consecuencias imprevistas: ganar sin estresar a nadie, a base de cartas de control
        $usage   = $player['card_details'] ?? [];
        $control = array_sum(array_map(
            fn($cardId) => (int) ($usage["card_{$cardId}"] ?? 0),
            [4, 6, 9, 12] // Robo, Laxante, Sabotaje, Recorte
        ));

        if ((int) ($player['damage_dealt'] ?? 0) === 0 && $control >= 4) {
            $unlocked[] = 'ach_middle_manager';
        }

        return $unlocked;
    }

    /**
     * Logros que suman varias partidas. La actual todavía no está guardada en la base de datos.
     */
    private function careerAchievements(User $user, array $player): array
    {
        $unlocked = [];
        $pending  = config('game.achievements.pending', []);

        // Partidas terminadas (las canceladas no cuentan), más la actual
        $gamesPlayed = 1 + DB::table('game_user')
            ->join('games', 'games.id', '=', 'game_user.game_id')
            ->where('game_user.user_id', $user->id)
            ->where('games.winner_role', '!=', 'canceled')
            ->count();

        if ($gamesPlayed >= 10) {
            $unlocked[] = 'ach_play_10';
        }

        if ($gamesPlayed >= 25) {
            $unlocked[] = 'ach_play_25';
        }

        if (!in_array('ach_bodyguard', $pending, true)) {
            $healed = (int) GameUser::where('user_id', $user->id)->sum('boss_healing_done')
                + (int) ($player['boss_healing_done'] ?? 0);

            if ($healed >= self::BODYGUARD_HEALING) {
                $unlocked[] = 'ach_bodyguard';
            }
        }

        return $unlocked;
    }

    private function hasMark(array $player, string $mark): bool
    {
        return (int) ($player['feats'][$mark] ?? 0) === 1;
    }

    /**
     * Evalúa logros que se desbloquean en mitad de la partida.
     * Devuelve los IDs de los logros recién desbloqueados (para notificar).
     */
    public function evaluateMidGameAchievements(int $userId, array $context): array
    {
        $user = User::find($userId);
        if (!$user) return [];

        $unlocked = [];

        // Suerte del Principiante: racha de 3+ robos extra con Suerte
        if (($context['luck_streak'] ?? 0) >= 3) {
            $achievementId = 'ach_luck';
            $alreadyHas = $user->achievements()
                ->where('achievements.id', $achievementId)
                ->exists();

            if (!$alreadyHas) {
                $user->achievements()->attach($achievementId, ['unlocked_at' => now()]);
                $unlocked[] = $achievementId;
            }
        }


        return $unlocked;
    }
}

