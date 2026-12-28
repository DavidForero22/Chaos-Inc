<?php
// app/Services/Admin/AnalyticsService.php

namespace App\Services\Admin;

use App\Models\Game;
use App\Models\GameCardUsage;
use App\Models\User;
use App\Models\SocialAccount;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class AnalyticsService
{
    /**
     * Obtiene todos los datos del dashboard de analíticas.
     *
     * @param int $days Días hacia atrás para crecimiento y heatmap (0 = todo)
     * @return array
     */
    public function getDashboardData(int $days = 30): array
    {
        $cacheKey = "admin:analytics:dashboard:{$days}";
        // Cache por 10 minutos (600 segundos)
        return Cache::remember($cacheKey, 600, function () use ($days) {
            return [
                'win_rate'       => $this->getWinRate(),
                'top_cards'      => $this->getTopCards(),
                'user_growth'    => $this->getUserGrowth($days),
                'social_auth'    => $this->getSocialAuthStats(),
                'games_per_day'  => $this->getGamesPerDay($days),
                'duration'       => $this->getDuration($days),
                'peak_hours'     => $this->getPeakHours($days),
                'retention'      => $this->getRetention($days),
                'players_per_game' => $this->getPlayersPerGame($days),
            ];
        });
    }

    /**
     * Tasa de victorias por rol (incluye canceladas).
     */
    private function getWinRate(): array
    {
        $total = Game::withoutBots()->count();
        if ($total === 0) {
            return [
                'boss'      => 0,
                'secretary' => 0,
                'intern'    => 0,
                'union'     => 0,
                'canceled'  => 0,
            ];
        }

        $counts = Game::withoutBots()->select('winner_role', DB::raw('count(*) as total'))
            ->groupBy('winner_role')
            ->pluck('total', 'winner_role')
            ->toArray();

        // Asegurar que todas las claves existen
        $roles = ['boss', 'secretary', 'intern', 'union', 'canceled'];
        $result = [];
        foreach ($roles as $role) {
            $result[$role] = round(($counts[$role] ?? 0) / $total * 100, 1);
        }
        return $result;
    }

    /**
     * Top 10 cartas más usadas (suma de times_played).
     */
    private function getTopCards(): array
    {
        // Delegar el JOIN a la base de datos
        $top = GameCardUsage::with('card')
            ->whereIn('game_id', Game::withoutBots()->select('id'))
            ->select('card_id', DB::raw('SUM(times_played) as total'))
            ->groupBy('card_id')
            ->orderBy('total', 'desc')
            ->limit(10)
            ->get();

        $result = [];
        foreach ($top as $item) {
            $result[] = [
                'id'    => (int) $item->card_id,
                // Extraer el nombre directamente de la relación
                'name'  => $item->card->base_name ?? 'Carta desconocida',
                'total' => (int) $item->total,
            ];
        }

        return $result;
    }

    /**
     * Crecimiento de usuarios registrados vs invitados (acumulado por día).
     * Si $days > 0, limita a los últimos N días.
     */
    private function getUserGrowth(int $days = 30): array
    {
        $query = User::select(
            DB::raw('DATE(created_at) as date'),
            DB::raw('SUM(CASE WHEN is_guest = 0 THEN 1 ELSE 0 END) as registered_daily'),
            DB::raw('SUM(CASE WHEN is_guest = 1 THEN 1 ELSE 0 END) as guests_daily')
        )
            ->groupBy('date')
            ->orderBy('date', 'asc');

        if ($days > 0) {
            $query->where('created_at', '>=', Carbon::now()->subDays($days));
        }

        $daily = $query->get();

        // Calcular acumulado
        $registeredAcc = 0;
        $guestsAcc = 0;
        $result = [];
        foreach ($daily as $row) {
            $registeredAcc += $row->registered_daily;
            $guestsAcc += $row->guests_daily;
            $result[] = [
                'date'       => $row->date,
                'registered' => $registeredAcc,
                'guests'     => $guestsAcc,
            ];
        }
        return $result;
    }

    /**
     * Estadísticas de métodos de acceso.
     * - google: usuarios activos con social_account provider = 'google'
     * - discord: usuarios activos con provider = 'discord'
     * - email: usuarios activos sin ninguna social_account
     */
    private function getSocialAuthStats(): array
    {
        // Contar usuarios activos que tienen cuenta de Google
        $googleCount = User::whereHas('socialAccounts', function ($query) {
            $query->where('provider_name', 'google');
        })->count();

        // Contar usuarios activos que tienen cuenta de Discord
        $discordCount = User::whereHas('socialAccounts', function ($query) {
            $query->where('provider_name', 'discord');
        })->count();

        // Usuarios registrados (no invitados) y activos que no tienen ninguna social account
        $emailCount = User::where('is_guest', false)
            ->whereDoesntHave('socialAccounts')
            ->count();

        return [
            'google'  => $googleCount,
            'discord' => $discordCount,
            'email'   => $emailCount,
        ];
    }

    /** Consulta de partidas entre personas limitada al periodo (0 = todo) */
    private function gamesInPeriod(int $days)
    {
        return Game::withoutBots()->when($days > 0, fn($q) => $q->where('created_at', '>=', Carbon::now()->subDays($days)));
    }

    /**
     * Partidas terminadas y canceladas por día.
     */
    private function getGamesPerDay(int $days): array
    {
        return $this->gamesInPeriod($days)
            ->select(
                DB::raw('DATE(created_at) as date'),
                DB::raw("SUM(CASE WHEN winner_role = 'canceled' THEN 0 ELSE 1 END) as finished"),
                DB::raw("SUM(CASE WHEN winner_role = 'canceled' THEN 1 ELSE 0 END) as canceled")
            )
            ->groupBy('date')
            ->orderBy('date')
            ->get()
            ->map(fn($r) => ['date' => $r->date, 'finished' => (int) $r->finished, 'canceled' => (int) $r->canceled])
            ->all();
    }

    /**
     * Duración: media, mediana y reparto por tramos de minutos.
     */
    private function getDuration(int $days): array
    {
        $values = $this->gamesInPeriod($days)
            ->whereNotNull('duration_seconds')
            ->where('winner_role', '!=', 'canceled')
            ->orderBy('duration_seconds')
            ->pluck('duration_seconds')
            ->map(fn($v) => (int) $v)
            ->all();

        $n = count($values);
        $buckets = ['< 10' => 0, '10-20' => 0, '20-30' => 0, '30-45' => 0, '> 45' => 0];
        foreach ($values as $v) {
            $m = $v / 60;
            $key = $m < 10 ? '< 10' : ($m < 20 ? '10-20' : ($m < 30 ? '20-30' : ($m < 45 ? '30-45' : '> 45')));
            $buckets[$key]++;
        }

        return [
            'count'   => $n,
            'average' => $n ? (int) round(array_sum($values) / $n) : null,
            'median'  => $n ? $values[intdiv($n, 2)] : null,
            'buckets' => collect($buckets)->map(fn($count, $label) => ['label' => $label, 'count' => $count])->values()->all(),
        ];
    }

    /**
     * Horas punta: partidas por día de la semana (0 = lunes) y hora, en hora de España.
     */
    private function getPeakHours(int $days): array
    {
        $grid = array_fill(0, 7, array_fill(0, 24, 0));

        $this->gamesInPeriod($days)->pluck('created_at')->each(function ($date) use (&$grid) {
            $local = Carbon::parse($date)->timezone('Europe/Madrid');
            $grid[$local->dayOfWeekIso - 1][$local->hour]++;
        });

        return $grid;
    }

    /**
     * Retención: de los registrados que jugaron en el periodo, cuántos jugaron
     * en más de un día distinto y cuántos jugaban ya antes del periodo.
     * Aquí sí cuentan las partidas con bots: se mide si la gente vuelve.
     */
    private function getRetention(int $days): array
    {
        $since = $days > 0 ? Carbon::now()->subDays($days) : null;

        $perUser = DB::table('game_user')
            ->where('is_guest', false)
            ->whereNotNull('user_id')
            ->when($since, fn($q) => $q->where('created_at', '>=', $since))
            ->select('user_id', DB::raw('COUNT(DISTINCT DATE(created_at)) as days_played'))
            ->groupBy('user_id')
            ->get();

        $active = $perUser->count();
        $returning = $perUser->where('days_played', '>', 1)->count();

        $veterans = 0;
        if ($since && $active > 0) {
            $veterans = DB::table('game_user')
                ->whereIn('user_id', $perUser->pluck('user_id'))
                ->where('created_at', '<', $since)
                ->distinct()
                ->count('user_id');
        }

        return [
            'activePlayers'   => $active,
            'returning'       => $returning,
            'returningRate'   => $active ? round($returning / $active * 100) : 0,
            'newPlayers'      => $since ? $active - $veterans : $active,
            'veteranPlayers'  => $veterans,
        ];
    }

    /**
     * Cuántas partidas se juegan con 3, 4, 5 o 6 jugadores.
     */
    private function getPlayersPerGame(int $days): array
    {
        $since = $days > 0 ? Carbon::now()->subDays($days) : null;

        $sizes = DB::table('game_user')
            ->join('games', 'games.id', '=', 'game_user.game_id')
            ->where('games.bots', 0)
            ->when($since, fn($q) => $q->where('games.created_at', '>=', $since))
            ->select('game_user.game_id', DB::raw('count(*) as players'))
            ->groupBy('game_user.game_id')
            ->pluck('players');

        $result = [];
        foreach ([3, 4, 5, 6] as $n) {
            $result[] = ['players' => $n, 'games' => $sizes->filter(fn($p) => (int) $p === $n)->count()];
        }

        return $result;
    }
}
