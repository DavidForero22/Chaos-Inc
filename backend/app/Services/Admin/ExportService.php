<?php
// app/Services/Admin/ExportService.php

namespace App\Services\Admin;

use App\Models\Game;
use App\Models\User;
use App\Services\Game\Engine\ExperienceService;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Exportación a CSV (separador «;» y BOM para que Excel en español lo abra bien).
 */
class ExportService
{
    private const ROLE_LABELS = [
        'boss' => 'Jefe', 'secretary' => 'Secretario', 'intern' => 'Becaria',
        'union' => 'Sindicato', 'canceled' => 'Cancelada',
    ];

    public function users(array $filters): StreamedResponse
    {
        $query = User::query()
            ->when(!empty($filters['search']), fn($q) => $q->where('username', 'LIKE', '%' . $filters['search'] . '%'))
            ->when(($filters['role'] ?? 'all') === 'guest', fn($q) => $q->where('is_guest', true))
            ->when(in_array($filters['role'] ?? 'all', ['user', 'admin'], true), fn($q) => $q->where('role', $filters['role'])->where('is_guest', false))
            ->when(($filters['status'] ?? 'all') === 'suspended', fn($q) => $q->whereNotNull('suspended_at')
                ->where(fn($w) => $w->whereNull('suspended_until')->orWhere('suspended_until', '>', now())))
            ->withCount('games')
            ->orderBy('id');

        return $this->stream('usuarios', [
            'ID', 'Usuario', 'Correo', 'Rol', 'Invitado', 'Nivel', 'XP', 'Partidas',
            'Alta', 'Última conexión', 'Suspendido hasta',
        ], function ($out) use ($query) {
            $query->chunk(500, function ($users) use ($out) {
                foreach ($users as $u) {
                    $this->row($out, [
                        $u->id,
                        $u->username,
                        $u->email,
                        $u->role,
                        $u->is_guest ? 'Sí' : 'No',
                        ExperienceService::levelFromXp((int) $u->total_xp),
                        $u->total_xp,
                        $u->games_count,
                        $this->date($u->created_at),
                        $this->date($u->last_seen_at),
                        $u->isSuspended() ? ($u->suspended_until ? $this->date($u->suspended_until) : 'Indefinido') : '',
                    ]);
                }
            });
        });
    }

    public function games(array $filters): StreamedResponse
    {
        $query = Game::query()
            ->when(!empty($filters['winner']) && $filters['winner'] !== 'all', fn($q) => $q->where('winner_role', $filters['winner']))
            ->orderByDesc('id');

        $players = (int) ($filters['players'] ?? 0);
        if ($players > 0) {
            $query->whereIn('id', DB::table('game_user')->select('game_id')->groupBy('game_id')->havingRaw('count(*) = ?', [$players]));
        }

        return $this->stream('partidas', [
            'ID', 'Fecha', 'Ganador', 'Rondas', 'Eliminaciones', 'Duración (min)', 'Bots', 'Jugadores',
        ], function ($out) use ($query) {
            $query->chunk(300, function ($games) use ($out) {
                $names = DB::table('game_user')->whereIn('game_id', $games->pluck('id'))
                    ->get(['game_id', 'display_name', 'role', 'has_won'])
                    ->groupBy('game_id');

                foreach ($games as $g) {
                    $list = ($names[$g->id] ?? collect())
                        ->map(fn($p) => $p->display_name . ' (' . (self::ROLE_LABELS[$p->role] ?? $p->role) . ($p->has_won ? ', gana' : '') . ')')
                        ->implode(', ');

                    $this->row($out, [
                        $g->id,
                        $this->date($g->created_at),
                        self::ROLE_LABELS[$g->winner_role] ?? $g->winner_role,
                        $g->total_rounds,
                        $g->total_eliminations,
                        $g->duration_seconds !== null ? round($g->duration_seconds / 60, 1) : '',
                        $g->bots,
                        $list,
                    ]);
                }
            });
        });
    }

    private function stream(string $name, array $header, callable $body): StreamedResponse
    {
        $file = "chaos-resources-{$name}-" . now()->format('Y-m-d') . '.csv';

        return response()->streamDownload(function () use ($header, $body) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            $this->row($out, $header);
            $body($out);
            fclose($out);
        }, $file, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function row($out, array $values): void
    {
        // Evita que Excel interprete como fórmula un valor que empiece por = + - @
        $safe = array_map(function ($v) {
            $v = (string) ($v ?? '');
            return preg_match('/^[=+\-@\t\r]/', $v) ? "'" . $v : $v;
        }, $values);

        fputcsv($out, $safe, ';', '"', '');
    }

    private function date($value): string
    {
        return $value ? $value->timezone('Europe/Madrid')->format('d/m/Y H:i') : '';
    }
}
