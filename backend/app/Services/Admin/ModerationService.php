<?php
// app/Services/Admin/ModerationService.php

namespace App\Services\Admin;

use App\Models\AdminAction;
use App\Models\PlayerReport;
use App\Models\User;
use App\Services\Game\Engine\ExperienceService;
use App\Services\Lobby\LiveRoomService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Revisión de nombres y fotos, suspensiones y expediente de usuario.
 */
class ModerationService
{
    // ─────────────────────────── Cola de revisión ───────────────────────────

    /** ¿El nombre contiene alguna palabra de la lista? Devuelve la palabra o null */
    public function flaggedWord(string $username): ?string
    {
        $normalized = Str::of(Str::ascii($username))->lower()
            ->replace(['0', '1', '3', '4', '5', '7', '@', '$'], ['o', 'i', 'e', 'a', 's', 't', 'a', 's'])
            ->replaceMatches('/[^a-z]/', '')
            ->toString();

        foreach (config('moderation.blocked_words', []) as $word) {
            $needle = preg_replace('/[^a-z]/', '', Str::lower(Str::ascii($word)));
            if ($needle !== '' && str_contains($normalized, $needle)) {
                return $word;
            }
        }

        return null;
    }

    /** Usuarios con nombre sin revisar que contiene una palabra de la lista */
    private function flaggedNameUsers()
    {
        return User::where('is_guest', false)
            ->whereNull('name_reviewed_at')
            ->get(['id', 'username', 'avatar', 'created_at', 'updated_at'])
            ->map(fn($u) => [$u, $this->flaggedWord($u->username)])
            ->filter(fn($pair) => $pair[1] !== null);
    }

    /** Fotos cambiadas y no revisadas desde el último cambio */
    private function pendingAvatarQuery()
    {
        return User::whereNotNull('avatar')
            ->whereNotNull('avatar_changed_at')
            ->where(fn($q) => $q->whereNull('avatar_reviewed_at')
                ->orWhereColumn('avatar_reviewed_at', '<', 'avatar_changed_at'));
    }

    public function pendingCount(): int
    {
        return $this->flaggedNameUsers()->count() + $this->pendingAvatarQuery()->count();
    }

    public function getQueue(): array
    {
        $names = $this->flaggedNameUsers()
            ->sortByDesc(fn($pair) => $pair[0]->updated_at)
            ->take(100)
            ->map(fn($pair) => [
                'userId'   => $pair[0]->id,
                'username' => $pair[0]->username,
                'avatar'   => $pair[0]->avatar,
                'word'     => $pair[1],
                'since'    => $pair[0]->updated_at?->toIso8601String(),
            ])->values();

        $avatars = $this->pendingAvatarQuery()
            ->orderByDesc('avatar_changed_at')
            ->limit(100)
            ->get(['id', 'username', 'avatar', 'avatar_changed_at'])
            ->map(fn($u) => [
                'userId'    => $u->id,
                'username'  => $u->username,
                'avatar'    => $u->avatar,
                'changedAt' => $u->avatar_changed_at?->toIso8601String(),
            ]);

        return ['names' => $names, 'avatars' => $avatars];
    }

    public function approveName(User $user): void
    {
        $user->forceFill(['name_reviewed_at' => now()])->saveQuietly();
    }

    public function approveAvatar(User $user): void
    {
        $user->forceFill(['avatar_reviewed_at' => now()])->saveQuietly();
    }

    /**
     * Cambia el nombre. Sin nombre nuevo, pone «Empleado_<id>».
     */
    public function rename(User $user, ?string $newName): string
    {
        $newName = trim((string) $newName) ?: "Empleado_{$user->id}";

        if (User::where('username', $newName)->where('id', '!=', $user->id)->exists()) {
            throw ValidationException::withMessages(['username' => 'Ese nombre ya está en uso.']);
        }

        $user->forceFill([
            'username'         => $newName,
            'name_reviewed_at' => now(),
        ])->save();

        return $newName;
    }

    /** Quita la foto de perfil (y borra el archivo si estaba en el servidor) */
    public function removeAvatar(User $user): void
    {
        if ($user->avatar && !str_starts_with($user->avatar, 'http')) {
            Storage::disk('public')->delete($user->avatar);
        }

        $user->forceFill([
            'avatar'             => null,
            'avatar_reviewed_at' => now(),
            'avatar_changed_at'  => null,
        ])->save();
    }

    // ─────────────────────────── Suspensiones ───────────────────────────

    /**
     * Suspende la cuenta. $days null = para siempre.
     * Si estaba esperando en una sala, se le saca de ella.
     */
    public function suspend(User $user, ?int $days, string $reason): void
    {
        $user->forceFill([
            'suspended_at'      => now(),
            'suspended_until'   => $days ? now()->addDays($days) : null,
            'suspension_reason' => $reason,
        ])->saveQuietly();

        $roomId = Redis::get("player:{$user->id}:room");
        if ($roomId && Redis::hget("room:{$roomId}:state", 'status') !== 'in_game') {
            try {
                app(LiveRoomService::class)->leaveRoom($roomId, (string) $user->id);
            } catch (\Throwable $e) {
                Log::warning("No se pudo sacar al usuario suspendido {$user->id} de la sala {$roomId}: {$e->getMessage()}");
            }
        }
    }

    public function unsuspend(User $user): void
    {
        $user->forceFill([
            'suspended_at'      => null,
            'suspended_until'   => null,
            'suspension_reason' => null,
        ])->saveQuietly();
    }

    // ─────────────────────────── Expediente ───────────────────────────

    public function getDossier(User $user): array
    {
        $user->loadMissing(['socialAccounts', 'achievements']);

        $stats = DB::table('game_user')
            ->where('user_id', $user->id)
            ->selectRaw('COUNT(*) as games, SUM(has_won) as wins, SUM(damage_dealt) as damage,
                         SUM(eliminations) as eliminations, MAX(created_at) as last_game')
            ->first();

        $favouriteRole = DB::table('game_user')->where('user_id', $user->id)
            ->select('role', DB::raw('count(*) as total'))
            ->groupBy('role')->orderByDesc('total')->value('role');

        $recentGames = DB::table('game_user')
            ->join('games', 'games.id', '=', 'game_user.game_id')
            ->where('game_user.user_id', $user->id)
            ->orderByDesc('games.created_at')
            ->limit(15)
            ->get(['games.id', 'games.created_at', 'games.winner_role', 'game_user.role', 'game_user.has_won'])
            ->map(fn($g) => [
                'id'       => $g->id,
                'playedAt' => \Carbon\Carbon::parse($g->created_at)->toIso8601String(),
                'role'     => $g->role,
                'won'      => (bool) $g->has_won,
                'canceled' => $g->winner_role === 'canceled',
            ]);

        $friends = DB::table('friendships')->where('status', 'accepted')
            ->where(fn($q) => $q->where('sender_id', $user->id)->orWhere('receiver_id', $user->id))
            ->count();

        $history = AdminAction::where('target_type', 'user')->where('target_id', (string) $user->id)
            ->latest('id')->limit(20)->get()
            ->map(fn($a) => [
                'id'      => $a->id,
                'action'  => $a->action,
                'admin'   => $a->admin_name,
                'details' => $a->details,
                'at'      => $a->created_at->toIso8601String(),
            ]);

        $games = (int) ($stats->games ?? 0);
        $wins  = (int) ($stats->wins ?? 0);

        return [
            'id'          => $user->id,
            'username'    => $user->username,
            'email'       => $user->email,
            'avatar'      => $user->avatar,
            'role'        => $user->role,
            'isGuest'     => $user->is_guest,
            'joinedAt'    => $user->created_at->toIso8601String(),
            'lastSeenAt'  => $user->last_seen_at?->toIso8601String(),
            'totalXp'     => $user->total_xp,
            'level'       => ExperienceService::levelFromXp((int) $user->total_xp),
            'providers'   => $user->socialAccounts->pluck('provider_name')->values(),
            'hasPassword' => !is_null($user->password),
            'suspension'  => $user->isSuspended() ? [
                'since'  => $user->suspended_at?->toIso8601String(),
                'until'  => $user->suspended_until?->toIso8601String(),
                'reason' => $user->suspension_reason,
            ] : null,
            'stats' => [
                'games'         => $games,
                'wins'          => $wins,
                'winRate'       => $games > 0 ? round($wins / $games * 100) : 0,
                'damage'        => (int) ($stats->damage ?? 0),
                'eliminations'  => (int) ($stats->eliminations ?? 0),
                'favouriteRole' => $favouriteRole,
                'lastGameAt'    => $stats->last_game ? \Carbon\Carbon::parse($stats->last_game)->toIso8601String() : null,
                'friends'       => $friends,
                'achievements'  => $user->achievements->count(),
            ],
            'recentGames' => $recentGames,
            'reports'     => [
                'received' => PlayerReport::where('reported_user_id', $user->id)->count(),
                'pending'  => PlayerReport::where('reported_user_id', $user->id)->where('status', 'pending')->count(),
                'made'     => PlayerReport::where('reporter_id', $user->id)->count(),
            ],
            'history'     => $history,
        ];
    }
}
