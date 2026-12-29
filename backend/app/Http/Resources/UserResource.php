<?php
// app/Http/Resources/UserResource.php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // ¿Quién está pidiendo los datos?
        $currentUser = $request->user();

        // ¿Tiene permiso para ver datos privados (email)?
        $canViewSensitiveData = $currentUser && (
            $currentUser->id === $this->id || $currentUser->role === 'admin'
        );

        // Los amigos vienen de dos relaciones distintas; se fusionan si alguna está cargada
        $friendsLoaded = $this->relationLoaded('friendsOfMine') || $this->relationLoaded('friendOf');


        return [
            'id'       => $this->id,
            'username' => $this->username,

            // El email solo viaja en el JSON si tiene permiso. 
            // Si no, la clave 'email' ni siquiera existirá en la respuesta.
            'email'    => $this->when($canViewSensitiveData, $this->email),

            // Ni cómo entra ni si es de la administración: facilitaría elegir a quién atacar
            'hasPassword' => $this->when($canViewSensitiveData, fn() => !is_null($this->password)),
            'role'     => $this->when($canViewSensitiveData, $this->role),
            'isGuest'  => $this->is_guest,
            'look'     => $this->look,
            'totalXp'  => $this->total_xp,
            'coins'    => $this->when($canViewSensitiveData, fn() => (int) $this->coins),

            'socialAccounts' => $this->whenLoaded('socialAccounts', function () {
                return $this->socialAccounts->map(function ($account) {
                    return [
                        'provider' => $account->provider_name,
                    ];
                });
            }),

            // Solo viaja si el controlador cargó las relaciones de amistad
            'friends' => $this->when($friendsLoaded, function () {
                $friends = $this->getFriends(); // merge de ambas relaciones ya cargadas

                return $friends->map(fn($friend) => [
                    'id'       => $friend->id,
                    'username' => $friend->username,
                    'look'     => $friend->look,
                    'totalXp'  => $friend->total_xp,
                ]);
            }),

            'joinedAt'     => $this->created_at->toIso8601String(),

            // Datos de administración (solo el propio usuario o un administrador)
            'lastSeenAt'  => $this->when($canViewSensitiveData, fn() => $this->last_seen_at?->toIso8601String()),
            'suspension'  => $this->when($canViewSensitiveData && $this->isSuspended(), fn() => [
                'since'  => $this->suspended_at?->toIso8601String(),
                'until'  => $this->suspended_until?->toIso8601String(),
                'reason' => $this->suspension_reason,
            ]),
            'games'        => GameResource::collection($this->whenLoaded('games')),
            'achievements' => $this->whenLoaded('achievements', function () {
                return $this->achievements->map(function ($ach) {
                    return [
                        'id'         => $ach->id,
                        'unlockedAt' => $ach->pivot->unlocked_at,
                    ];
                });
            }),
        ];
    }
}
