<?php
// app/Services/Admin/AnnouncementService.php

namespace App\Services\Admin;

use App\Models\Announcement;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Facades\Cache;

/**
 * Aviso para todos los jugadores y modo mantenimiento.
 */
class AnnouncementService
{
    private const PUBLIC_CACHE = 'public:announcement';

    /** Lo que ve cualquier visitante (se pide al cargar la web) */
    public function current(): array
    {
        return Cache::remember(self::PUBLIC_CACHE, 30, function () {
            $a = Announcement::visible()->latest('id')->first();

            return [
                'announcement' => $a ? [
                    'id'      => $a->id,
                    'message' => $a->message,
                    'level'   => $a->level,
                ] : null,
                'maintenance' => [
                    'enabled' => Setting::getValue('maintenance') === '1',
                    'message' => Setting::getValue('maintenance_message'),
                ],
            ];
        });
    }

    public function history(int $limit = 20)
    {
        return Announcement::with('author:id,username')->latest('id')->limit($limit)->get()
            ->map(fn($a) => [
                'id'        => $a->id,
                'message'   => $a->message,
                'level'     => $a->level,
                'isActive'  => $a->is_active && (!$a->expires_at || $a->expires_at->isFuture()),
                'expiresAt' => $a->expires_at?->toIso8601String(),
                'author'    => $a->author?->username,
                'createdAt' => $a->created_at->toIso8601String(),
            ]);
    }

    /** Publica un aviso nuevo y retira el anterior: solo hay uno a la vez */
    public function publish(User $admin, string $message, string $level, ?int $hours): Announcement
    {
        Announcement::where('is_active', true)->update(['is_active' => false]);

        $a = Announcement::create([
            'message'    => $message,
            'level'      => $level,
            'is_active'  => true,
            'expires_at' => $hours ? now()->addHours($hours) : null,
            'created_by' => $admin->id,
        ]);

        Cache::forget(self::PUBLIC_CACHE);

        return $a;
    }

    public function withdraw(Announcement $a): void
    {
        $a->update(['is_active' => false]);
        Cache::forget(self::PUBLIC_CACHE);
    }

    public function setMaintenance(bool $enabled, ?string $message): void
    {
        Setting::setValue('maintenance', $enabled ? '1' : '0');
        Setting::setValue('maintenance_message', $message ?: null);
        Cache::forget(self::PUBLIC_CACHE);
    }
}
