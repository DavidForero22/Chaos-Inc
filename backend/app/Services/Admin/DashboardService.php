<?php
// app/Services/Admin/DashboardService.php

namespace App\Services\Admin;

use App\Models\AdminAction;
use App\Models\Game;
use App\Models\PlayerReport;
use App\Models\User;
use App\Support\CastHelper;
use App\Support\SoloRoom;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;

/**
 * Portada de la Sala de control: cifras con tendencia, actividad reciente
 * y salas en vivo.
 */
class DashboardService
{
    public function __construct(
        protected ModerationService $moderationService,
    ) {}

    /**
     * Resumen del periodo comparado con el periodo anterior de la misma duración.
     */
    public function getOverview(int $days): array
    {
        $now        = Carbon::now();
        $start      = $now->copy()->subDays($days - 1)->startOfDay();
        $prevStart  = $start->copy()->subDays($days);
        $dates      = $this->dateRange($start, $now);

        // --- Usuarios registrados ---
        $totalUsers = User::where('is_guest', false)->count();
        $newUsers   = User::where('is_guest', false)->where('created_at', '>=', $start)->count();
        $prevUsers  = User::where('is_guest', false)->whereBetween('created_at', [$prevStart, $start])->count();

        $usersBefore = $totalUsers - $newUsers;
        $usersDaily  = $this->dailyCounts(
            User::where('is_guest', false)->where('created_at', '>=', $start),
            'created_at'
        );
        $acc = $usersBefore;
        $usersSeries = array_map(function ($date) use (&$acc, $usersDaily) {
            $acc += $usersDaily[$date] ?? 0;
            return $acc;
        }, $dates);

        // --- Partidas entre personas. Las que tienen bots van aparte ---
        $gamesDaily = Game::withoutBots()->where('created_at', '>=', $start)
            ->select(
                DB::raw('DATE(created_at) as date'),
                DB::raw("SUM(CASE WHEN winner_role = 'canceled' THEN 0 ELSE 1 END) as finished"),
                DB::raw("SUM(CASE WHEN winner_role = 'canceled' THEN 1 ELSE 0 END) as canceled"),
                DB::raw('AVG(duration_seconds) as duration')
            )
            ->groupBy('date')
            ->get()
            ->keyBy('date');

        $games     = Game::withoutBots()->where('created_at', '>=', $start)->count();
        $prevGames = Game::withoutBots()->whereBetween('created_at', [$prevStart, $start])->count();
        $botGames  = Game::where('bots', '>', 0)->where('created_at', '>=', $start)->count();

        $gamesPerDay = array_map(fn($date) => [
            'date'     => $date,
            'finished' => (int) ($gamesDaily[$date]->finished ?? 0),
            'canceled' => (int) ($gamesDaily[$date]->canceled ?? 0),
        ], $dates);

        // --- Duración media (solo partidas con duración registrada) ---
        $duration     = Game::withoutBots()->where('created_at', '>=', $start)->whereNotNull('duration_seconds')->avg('duration_seconds');
        $prevDuration = Game::withoutBots()->whereBetween('created_at', [$prevStart, $start])->whereNotNull('duration_seconds')->avg('duration_seconds');
        $durationSeries = array_map(
            fn($date) => isset($gamesDaily[$date]) && $gamesDaily[$date]->duration !== null
                ? (int) round($gamesDaily[$date]->duration)
                : null,
            $dates
        );

        // --- Victorias por rol en el periodo ---
        $wins = Game::withoutBots()->where('created_at', '>=', $start)
            ->select('winner_role', DB::raw('count(*) as total'))
            ->groupBy('winner_role')
            ->pluck('total', 'winner_role');
        $winRate = [];
        foreach (['boss', 'secretary', 'union', 'intern', 'canceled'] as $role) {
            $winRate[$role] = (int) ($wins[$role] ?? 0);
        }

        // --- Ahora mismo ---
        $live = $this->getLiveRooms();
        $playingNow = array_sum(array_map(fn($r) => count(array_filter($r['players'], fn($p) => !$p['isBot'])), $live));

        return [
            'days' => $days,
            'kpis' => [
                'users' => [
                    'value'  => $totalUsers,
                    'delta'  => $newUsers,
                    'prev'   => $prevUsers,
                    'series' => $usersSeries,
                ],
                'games' => [
                    'value'  => $games,
                    'prev'   => $prevGames,
                    'withBots' => $botGames,
                    'series' => array_map(fn($d) => $d['finished'] + $d['canceled'], $gamesPerDay),
                ],
                'duration' => [
                    'value'  => $duration !== null ? (int) round($duration) : null,
                    'prev'   => $prevDuration !== null ? (int) round($prevDuration) : null,
                    'series' => $durationSeries,
                ],
                'playingNow' => [
                    'value'  => $playingNow,
                    'rooms'  => count($live),
                    'inGame' => count(array_filter($live, fn($r) => $r['status'] === 'in_game')),
                ],
            ],
            'gamesPerDay' => $gamesPerDay,
            'winRate'     => $winRate,
            'pending'     => [
                'reports'    => PlayerReport::where('status', 'pending')->count(),
                'moderation' => $this->moderationService->pendingCount(),
            ],
            'activity'    => $this->getActivity(),
        ];
    }

    /**
     * Últimos sucesos mezclados: altas, partidas, logros y acciones de administración.
     */
    public function getActivity(int $limit = 12): array
    {
        $items = collect();

        User::where('is_guest', false)->latest()->limit($limit)
            ->with('socialAccounts:id,user_id,provider_name')
            ->get(['id', 'username', 'created_at'])
            ->each(fn($u) => $items->push([
                'type'   => 'register',
                'at'     => $u->created_at,
                'user'   => ['id' => $u->id, 'name' => $u->username],
                'detail' => $u->socialAccounts->first()?->provider_name ?? 'email',
            ]));

        Game::latest()->limit($limit)->get(['id', 'winner_role', 'total_rounds', 'created_at'])
            ->each(fn($g) => $items->push([
                'type'   => 'game',
                'at'     => $g->created_at,
                'gameId' => $g->id,
                'detail' => $g->winner_role,
            ]));

        DB::table('achievement_user')
            ->join('users', 'users.id', '=', 'achievement_user.user_id')
            ->orderByDesc('achievement_user.unlocked_at')
            ->limit($limit)
            ->get(['users.id', 'users.username', 'achievement_user.achievement_id', 'achievement_user.unlocked_at'])
            ->each(fn($a) => $items->push([
                'type'   => 'achievement',
                'at'     => Carbon::parse($a->unlocked_at),
                'user'   => ['id' => $a->id, 'name' => $a->username],
                'detail' => $a->achievement_id,
            ]));

        AdminAction::latest('id')->limit($limit)->get()
            ->each(fn($a) => $items->push([
                'type'   => 'admin',
                'at'     => $a->created_at,
                'user'   => ['id' => $a->admin_id, 'name' => $a->admin_name],
                'detail' => $a->action,
                'target' => $a->target_label,
            ]));

        return $items->sortByDesc('at')->take($limit)->values()
            ->map(fn($i) => [...$i, 'at' => $i['at']->toIso8601String()])
            ->all();
    }

    /**
     * Salas abiertas ahora mismo, con ronda, tiempo y jugadores vivos.
     */
    public function getLiveRooms(): array
    {
        $roomIds = Redis::smembers('active_rooms');
        if (empty($roomIds)) {
            return [];
        }

        $results = Redis::pipeline(function ($pipe) use ($roomIds) {
            foreach ($roomIds as $id) {
                $pipe->hgetall("room:{$id}:info");
                $pipe->hgetall("room:{$id}:state");
                $pipe->smembers("room:{$id}:players");
            }
        });

        $rooms = [];
        foreach ($roomIds as $i => $id) {
            $info  = $results[$i * 3] ?: [];
            $state = $results[$i * 3 + 1] ?: [];
            $pids  = $results[$i * 3 + 2] ?: [];
            if (empty($info)) {
                continue;
            }

            $players = [];
            if (!empty($pids)) {
                $pinfo = Redis::pipeline(function ($pipe) use ($id, $pids) {
                    foreach ($pids as $pid) {
                        $pipe->hmget("room:{$id}:player:{$pid}:info", ['username', 'is_dead', 'user_id', 'is_guest']);
                    }
                });
                foreach ($pids as $k => $pid) {
                    [$name, $dead, $userId, $guest] = array_values($pinfo[$k] ?? []) + [null, null, null, null];
                    $players[] = [
                        'id'      => (string) $pid,
                        'userId'  => $userId ? (int) $userId : null,
                        'name'    => $name ?: "ID_{$pid}",
                        'isDead'  => CastHelper::toBool($dead ?? 0),
                        'isGuest' => CastHelper::toBool($guest ?? 0),
                        'isBot'   => SoloRoom::isBotId($pid),
                    ];
                }
            }

            $turnId   = $state['current_turn_player_id'] ?? null;
            $turnName = null;
            foreach ($players as $p) {
                if ($p['id'] === (string) $turnId) {
                    $turnName = $p['name'];
                }
            }

            $rooms[] = [
                'roomId'      => $id,
                'name'        => $info['name'] ?? 'Sala sin nombre',
                'ownerName'   => $info['owner_name'] ?? null,
                'status'      => $state['status'] ?? 'waiting',
                'isPrivate'   => CastHelper::toBool($info['is_private'] ?? 0),
                'isDebug'     => CastHelper::toBool($info['is_debug'] ?? 0),
                'maxPlayers'  => (int) ($info['max_players'] ?? 6),
                'turnTimeout' => (int) ($info['turn_timeout'] ?? 80),
                'round'       => isset($state['round_number']) ? (int) $state['round_number'] : null,
                'turnOf'      => $turnName,
                'createdAt'   => !empty($info['created_at']) ? Carbon::createFromTimestamp((int) $info['created_at'])->toIso8601String() : null,
                'startedAt'   => !empty($state['started_at']) ? Carbon::createFromTimestamp((int) $state['started_at'])->toIso8601String() : null,
                'players'     => $players,
            ];
        }

        // Primero las que están en partida; después, las más antiguas
        usort($rooms, fn($a, $b) => [$a['status'] !== 'in_game', $a['createdAt']] <=> [$b['status'] !== 'in_game', $b['createdAt']]);

        return $rooms;
    }

    /** Lista de fechas Y-m-d entre dos días (incluidos) */
    private function dateRange(Carbon $from, Carbon $to): array
    {
        return array_map(
            fn($d) => $d->format('Y-m-d'),
            iterator_to_array(CarbonPeriod::create($from->copy()->startOfDay(), $to->copy()->startOfDay()))
        );
    }

    /** Recuento por día de una consulta */
    private function dailyCounts($query, string $column): array
    {
        return $query->select(DB::raw("DATE({$column}) as date"), DB::raw('count(*) as total'))
            ->groupBy('date')
            ->pluck('total', 'date')
            ->map(fn($v) => (int) $v)
            ->all();
    }
}
