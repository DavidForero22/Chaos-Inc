<?php
// app/Services/Game/AchievementService.php

namespace App\Services\Game\Engine;

use App\Models\Friendship;
use App\Models\GameUser;
use App\Models\User;
use App\Services\GalleryService;
use App\Support\CharacterLook;
use App\Support\Festivity;
use Illuminate\Support\Facades\DB;

class AchievementService
{
    /** Estrés que hay que quitar a Jefes, sumando partidas, para «Lamebotas con Dientes» */
    private const BODYGUARD_HEALING = 15;

    /** Cumpleaños del juego (mes-día): su primer commit es del 19 de febrero de 2026 */
    private const BIRTHDAY = '02-19';

    /** Logro por entrar en cada fiesta */
    private const FESTIVE = [
        Festivity::CHINESE   => 'ach_lunar_new_year',
        Festivity::PATRICK   => 'ach_st_patrick',
        Festivity::EASTER    => 'ach_easter',
        Festivity::HALLOWEEN => 'ach_halloween',
        Festivity::CHRISTMAS => 'ach_christmas',
    ];

    /** Nivel de «Licencia para Despedir», por el 007 */
    private const LICENSE_LEVEL = 7;

    /** Amigos para «Hola, Don José» */
    private const FRIENDS = 5;

    /** Piezas especiales puestas a la vez para «El Diablo Viste de Oficina» */
    private const SPECIAL_PIECES = 3;

    public function __construct(
        private readonly GalleryService $galleryService,
        private readonly CoinService $coins,
    ) {}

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

        $isNew = DB::table('achievement_user')->insertOrIgnore([
            'user_id'        => $user->id,
            'achievement_id' => $achievementId,
            'unlocked_at'    => $now,
            'created_at'     => $now,
            'updated_at'     => $now,
        ]) > 0;

        if ($isNew) {
            $this->coins->payAchievement($user, $achievementId);
        }

        return $isNew;
    }

    /**
     * Logros por conectarse. Devuelve los que acaba de conseguir.
     *
     * @return string[]
     */
    public function evaluateLoginAchievements(User $user): array
    {
        // La fecha la pone el servidor: con la del dispositivo bastaría con cambiar el reloj
        $today = now('Europe/Madrid');
        $dated = array_filter([
            $today->format('m-d') === self::BIRTHDAY ? 'ach_company_birthday' : null,
            self::FESTIVE[Festivity::on($today)] ?? null,
        ]);

        return [
            ...array_values(array_filter($dated, fn(string $id) => $this->grant($user, $id))),
            ...$this->evaluateProgressAchievements($user),
        ];
    }

    /** Creado por…: ha entrado en la habitación secreta de la web */
    public function enterSecretRoom(User $user): array
    {
        return $this->grant($user, 'ach_secret_room') ? ['ach_secret_room'] : [];
    }

    /**
     * Logros que dependen de lo que ya tiene guardado: cartas descubiertas, nivel, amigos,
     * personaje y compras. Quien ya cumpliera uno antes de que existiera también lo recibe. Al terminar
     * una partida hay que llamarlo cuando ya esté todo guardado.
     *
     * @return string[]
     */
    public function evaluateProgressAchievements(User $user): array
    {
        if ($user->is_guest) {
            return [];
        }

        $forSale    = CharacterLook::forSale();
        $conditions = [
            'ach_library_rat'  => fn() => $this->galleryService->hasDiscoveredEveryCard($user),
            'ach_level_7'      => fn() => ExperienceService::levelFromXp((int) $user->total_xp) >= self::LICENSE_LEVEL,
            'ach_five_friends' => fn() => $user->friendsOfMine()->count() + $user->friendOf()->count() >= self::FRIENDS,
            'ach_three_pieces' => fn() => CharacterLook::countSpecial($user->look) >= self::SPECIAL_PIECES,
            // Se queda aunque la tienda crezca después
            'ach_whole_shop'   => fn() => DB::table('purchased_pieces')->where('user_id', $user->id)->whereIn('piece', $forSale)->count() === count($forSale),
        ];

        // Solo se comprueban los que le faltan
        $owned = $user->achievements()->whereIn('achievements.id', array_keys($conditions))->pluck('achievements.id')->all();

        return array_values(array_filter(
            array_diff(array_keys($conditions), $owned),
            fn(string $id) => $conditions[$id]() && $this->grant($user, $id)
        ));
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
                ...$this->friendlyFireAchievements($user, $player, $playersData),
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

                    foreach ($newUnlocks as $achId) {
                        $this->coins->payAchievement($user, $achId);
                    }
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
     * ¿Tú También, Bruto?: ha eliminado a un amigo, se gane o se pierda.
     */
    private function friendlyFireAchievements(User $user, array $player, array $playersData): array
    {
        $victims = array_filter(
            $playersData,
            fn($p) => !$p['is_guest'] && !empty($p['user_id']) && $this->hasMark($player, "killed:{$p['player_id']}")
        );

        if (!$victims) {
            return [];
        }

        $isFriend = Friendship::where('status', 'accepted')
            ->where(function ($query) use ($user, $victims) {
                $ids = array_column($victims, 'user_id');
                $query->where(fn($q) => $q->where('sender_id', $user->id)->whereIn('receiver_id', $ids))
                    ->orWhere(fn($q) => $q->where('receiver_id', $user->id)->whereIn('sender_id', $ids));
            })
            ->exists();

        return $isFriend ? ['ach_friend_fire'] : [];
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

        // Los Intocables de Recursos Humanos
        if ((int) ($player['damage_received'] ?? 0) === 0) {
            $unlocked[] = 'ach_untouchable';
        }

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
        $finished = DB::table('game_user')
            ->join('games', 'games.id', '=', 'game_user.game_id')
            ->where('game_user.user_id', $user->id)
            ->where('games.winner_role', '!=', 'canceled');

        $gamesPlayed = 1 + (clone $finished)->count();

        if ($gamesPlayed >= 10) {
            $unlocked[] = 'ach_play_10';
        }

        if ($gamesPlayed >= 25) {
            $unlocked[] = 'ach_play_25';
        }

        if ($gamesPlayed >= 42) {
            $unlocked[] = 'ach_play_42';
        }

        if ($player['has_won']) {
            // Las tres anteriores, de la más reciente a la más antigua
            $previous = $finished->orderByDesc('game_user.id')->limit(3)->pluck('has_won')
                ->map(fn($won) => (bool) $won)->all();

            // Tres en Raya: esta y las dos anteriores
            if (array_slice($previous, 0, 2) === [true, true]) {
                $unlocked[] = 'ach_win_streak';
            }

            // Un Asalto Más: esta, después de tres derrotas seguidas
            if ($previous === [false, false, false]) {
                $unlocked[] = 'ach_comeback';
            }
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
                $this->coins->payAchievement($user, $achievementId);
                $unlocked[] = $achievementId;
            }
        }


        return $unlocked;
    }
}

