<?php
// app/Services/Admin/ContentStatsService.php

namespace App\Services\Admin;

use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Cartas (uso y victorias cuando se juegan) y logros (quién los tiene).
 */
class ContentStatsService
{
    public const CACHE_KEY = 'admin:content-stats';

    public function get(): array
    {
        return Cache::remember(self::CACHE_KEY, 600, fn() => [
            'cards'        => $this->cards(),
            'achievements' => $this->achievements(),
        ]);
    }

    private function cards(): array
    {
        $catalog = collect(config('game.cards.cards', []))->keyBy('id');

        // Uso de cada carta y si quien la jugó ganó esa partida. Sin las partidas con bots
        $rows = DB::table('game_card_usage as u')
            ->join('game_user as gu', function ($j) {
                $j->on('gu.game_id', '=', 'u.game_id')->on('gu.user_id', '=', 'u.user_id');
            })
            ->join('games as g', 'g.id', '=', 'u.game_id')
            ->where('g.bots', 0)
            ->groupBy('u.card_id')
            ->select(
                'u.card_id',
                DB::raw('SUM(u.times_played) as played'),
                DB::raw('COUNT(DISTINCT u.game_id) as games'),
                DB::raw('COUNT(DISTINCT CASE WHEN gu.has_won = 1 THEN u.game_id END) as won_games')
            )
            ->get()
            ->keyBy('card_id');

        $discovered = DB::table('user_discovered_cards')
            ->select('card_id', DB::raw('count(*) as total'))
            ->groupBy('card_id')
            ->pluck('total', 'card_id');

        return $catalog->map(function ($card, $id) use ($rows, $discovered) {
            $r = $rows[$id] ?? null;
            $games = (int) ($r->games ?? 0);

            return [
                'id'         => (int) $id,
                'name'       => $card['base_name'] ?? "Carta #{$id}",
                'type'       => $card['type'] ?? null,
                'image'      => $card['image'] ?? null,
                'category'   => $card['category'] ?? null,
                'played'     => (int) ($r->played ?? 0),
                'games'      => $games,
                'winRate'    => $games > 0 ? round(($r->won_games ?? 0) / $games * 100) : null,
                'discovered' => (int) ($discovered[$id] ?? 0),
            ];
        })->sortByDesc('played')->values()->all();
    }

    private function achievements(): array
    {
        $players = User::where('is_guest', false)->count();

        $counts = DB::table('achievement_user')
            ->select('achievement_id', DB::raw('count(*) as total'), DB::raw('MAX(unlocked_at) as last'))
            ->groupBy('achievement_id')
            ->get()
            ->keyBy('achievement_id');

        return DB::table('achievements')->pluck('id')->map(fn($id) => [
            'id'       => $id,
            'count'    => (int) ($counts[$id]->total ?? 0),
            'percent'  => $players > 0 ? round(($counts[$id]->total ?? 0) / $players * 100, 1) : 0,
            'lastAt'   => isset($counts[$id]) ? \Carbon\Carbon::parse($counts[$id]->last)->toIso8601String() : null,
        ])->sortByDesc('count')->values()->all();
    }
}
