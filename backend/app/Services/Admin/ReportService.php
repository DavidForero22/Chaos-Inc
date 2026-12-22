<?php
// app/Services/Admin/ReportService.php

namespace App\Services\Admin;

use App\Models\PlayerReport;
use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Denuncias entre jugadores: crearlas (jugador) y resolverlas (administración).
 */
class ReportService
{
    /** Máximo de denuncias que puede enviar un jugador en 24 horas */
    private const DAILY_LIMIT = 10;

    public function create(User $reporter, array $data): PlayerReport
    {
        $reportedId = $data['reported_user_id'] ?? null;

        if ($reportedId && (int) $reportedId === $reporter->id) {
            $this->fail('No puedes denunciarte a ti mismo.', 422);
        }

        $sentToday = PlayerReport::where('reporter_id', $reporter->id)
            ->where('created_at', '>=', now()->subDay())
            ->count();
        if ($sentToday >= self::DAILY_LIMIT) {
            $this->fail('Has enviado demasiadas denuncias hoy. Inténtalo mañana.', 429);
        }

        // Evitar duplicados: misma persona, pendiente, en la última hora
        $duplicate = PlayerReport::where('reporter_id', $reporter->id)
            ->where('status', 'pending')
            ->where('created_at', '>=', now()->subHour())
            ->where(fn($q) => $reportedId
                ? $q->where('reported_user_id', $reportedId)
                : $q->where('reported_name', $data['reported_name']))
            ->exists();
        if ($duplicate) {
            $this->fail('Ya has denunciado a este jugador hace poco. La administración lo revisará.', 409);
        }

        $reported = $reportedId ? User::find($reportedId) : null;

        return PlayerReport::create([
            'reporter_id'      => $reporter->id,
            'reporter_name'    => $reporter->username,
            'reported_user_id' => $reported?->id,
            'reported_name'    => $reported?->username ?? $data['reported_name'],
            'game_id'          => $data['game_id'] ?? null,
            'room_id'          => $data['room_id'] ?? null,
            'reason'           => $data['reason'],
            'comment'          => $data['comment'] ?? null,
        ]);
    }

    public function paginate(array $filters, int $perPage = 20)
    {
        $status = $filters['status'] ?? 'pending';

        return PlayerReport::query()
            ->with(['reported:id,username,avatar,suspended_at,suspended_until', 'resolver:id,username'])
            ->when($status !== 'all', fn($q) => $q->where('status', $status))
            ->orderByRaw("status = 'pending' DESC")
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    public function resolve(PlayerReport $report, User $admin, string $status, ?string $note): PlayerReport
    {
        $report->update([
            'status'          => $status,
            'resolved_by'     => $admin->id,
            'resolved_at'     => now(),
            'resolution_note' => $note,
        ]);

        return $report;
    }

    public static function toArray(PlayerReport $r): array
    {
        return [
            'id'           => $r->id,
            'reporterId'   => $r->reporter_id,
            'reporterName' => $r->reporter_name,
            'reportedId'   => $r->reported_user_id,
            'reportedName' => $r->reported_name,
            'reportedAvatar'    => $r->reported?->avatar,
            'reportedSuspended' => $r->reported?->isSuspended() ?? false,
            'gameId'       => $r->game_id,
            'roomId'       => $r->room_id,
            'reason'       => $r->reason,
            'comment'      => $r->comment,
            'status'       => $r->status,
            'resolvedBy'   => $r->resolver?->username,
            'resolvedAt'   => $r->resolved_at?->toIso8601String(),
            'note'         => $r->resolution_note,
            'createdAt'    => $r->created_at->toIso8601String(),
        ];
    }

    private function fail(string $message, int $status): never
    {
        throw new HttpResponseException(response()->json(['message' => $message], $status));
    }
}
