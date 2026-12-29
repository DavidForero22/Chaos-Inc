<?php
// app/Services/Game/Engine/CoinService.php

namespace App\Services\Game\Engine;

use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

/** Monedas que gana una cuenta. Lo que cuesta cada pieza está en CharacterLook::COINS */
class CoinService
{
    // Por partida
    const FINISH      = 40; // Terminarla, se gane o se pierda
    const WIN         = 40; // Además, ganarla
    const ELIMINATION = 10; // Por cada rival eliminado. Los del propio bando no se pagan
    const MVP         = 10; // Jugador con más daño en la partida

    /** Media jornada: por debajo de estos segundos la partida paga la mitad, para que no compense repetirlas contra bots */
    const SHORT_MATCH = 300;

    // Una sola vez
    const FIRST_MATCH = 100;
    const ACHIEVEMENT = 40;
    const RANK        = 150;

    /** Nivel en el que empieza cada rango, después del primero */
    const RANKS = [6, 11, 16, 21, 26, 31, 36, 41, 46];

    const FIRST_MATCH_CONCEPT = 'first_match';

    public static function rankConcept(int $level): string
    {
        return "rank_{$level}";
    }

    /** Rangos alcanzados con ese nivel */
    public static function ranksAt(int $level): array
    {
        return array_values(array_filter(self::RANKS, fn(int $rank) => $rank <= $level));
    }

    /**
     * Lo que paga una partida por jugarla, sin los pagos únicos.
     *
     * @param int      $share   Porcentaje según las personas de la mesa: el mismo que el de la experiencia
     * @param int|null $seconds Lo que ha durado. Si no se sabe, se paga entera
     */
    public static function forMatch(array $player, bool $isMvp, int $share, ?int $seconds): array
    {
        $short  = $seconds !== null && $seconds < self::SHORT_MATCH;
        $rivals = self::rivalsEliminated($player);

        // Se redondea cada concepto, para que el desglose sume justo el total
        $part = fn(int $coins) => (int) round($coins * $share / ($short ? 200 : 100));

        return [
            'short'        => $short,
            'finish'       => $part(self::FINISH),
            'win'          => $part($player['has_won'] ? self::WIN : 0),
            'eliminations' => ['count' => $rivals, 'coins' => $part($rivals * self::ELIMINATION)],
            'mvp'          => $part($isMvp ? self::MVP : 0),
        ];
    }

    /** AchievementTracker anota las eliminaciones del propio bando */
    private static function rivalsEliminated(array $player): int
    {
        $own = array_filter(array_keys($player['feats'] ?? []), fn($mark) => str_starts_with((string) $mark, 'killed_own:'));

        return max(0, (int) ($player['eliminations'] ?? 0) - count($own));
    }

    /**
     * Paga a un jugador la partida que acaba de terminar y devuelve su nómina. Hay que llamarlo
     * con la experiencia y los logros ya guardados: los rangos salen de ella y ellos ya están pagados.
     *
     * @param CarbonInterface $since Cuándo empezó: los logros pagados desde entonces salen en la nómina
     */
    public function payMatch(User $user, array $player, bool $isMvp, int $share, ?int $seconds, CarbonInterface $since): ?array
    {
        if ($user->is_guest) {
            return null;
        }

        $match  = self::forMatch($player, $isMvp, $share, $seconds);
        $earned = $match['finish'] + $match['win'] + $match['eliminations']['coins'] + $match['mvp'];
        User::whereKey($user->id)->increment('coins', $earned);

        $first = $this->payOnce($user, self::FIRST_MATCH_CONCEPT, self::FIRST_MATCH);
        $ranks = array_filter(
            self::ranksAt(ExperienceService::levelFromXp((int) $user->total_xp)),
            fn(int $level) => $this->payOnce($user, self::rankConcept($level), self::RANK) > 0
        );

        $achievements = DB::table('coin_payments')->where('user_id', $user->id)
            ->where('concept', 'like', 'ach%')
            ->where('coins', '>', 0)
            ->where('created_at', '>=', $since)
            ->pluck('coins');

        $extras = $first + count($ranks) * self::RANK + (int) $achievements->sum();

        return [
            'breakdown' => [
                'finish'       => $match['finish'],
                'win'          => $match['win'],          // 0 si ha perdido
                'eliminations' => $match['eliminations'], // Solo rivales
                'mvp'          => $match['mvp'],          // 0 si no fue MVP
                'first_match'  => $first,                 // 0 si no es la primera
                'achievements' => ['count' => $achievements->count(), 'coins' => (int) $achievements->sum()],
                'ranks'        => ['levels' => array_values($ranks), 'coins' => count($ranks) * self::RANK],
            ],
            'total_earned' => $earned + $extras,
            'share'        => $share,
            'short'        => $match['short'], // Media jornada
            'balance'      => (int) User::whereKey($user->id)->value('coins'),
        ];
    }

    public function payAchievement(User $user, string $achievementId): void
    {
        $this->payOnce($user, $achievementId, self::ACHIEVEMENT);
    }

    /** Paga algo que solo se cobra una vez en la vida de la cuenta. Devuelve las monedas, o 0 si ya estaba cobrado */
    private function payOnce(User $user, string $concept, int $coins): int
    {
        if ($user->is_guest) {
            return 0;
        }

        return DB::transaction(function () use ($user, $concept, $coins) {
            $new = DB::table('coin_payments')->insertOrIgnore([
                'user_id'    => $user->id,
                'concept'    => $concept,
                'coins'      => $coins,
                'created_at' => now(),
            ]);

            if (!$new) {
                return 0;
            }

            // También en el modelo, que puede viajar en la misma respuesta
            $user->increment('coins', $coins);

            return $coins;
        });
    }
}
