<?php
// app/Models/User.php

namespace App\Models;

use App\Support\CharacterLook;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\SoftDeletes;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    protected $fillable = [
        'username',
        'email',
        'password',
        'role',
        'is_guest',
        'look',
        'total_xp',
    ];

    protected $hidden = ['password', 'remember_token'];

    public function socialAccounts()
    {
        return $this->hasMany(SocialAccount::class);
    }

    public function games()
    {
        return $this->belongsToMany(Game::class)
            ->withPivot('is_guest', 'display_name', 'has_won', 'role', 'is_dead', 'damage_dealt', 'damage_received', 'healing_done', 'cards_played', 'passives_played', 'eliminations', 'dodged_attacks', 'cards_stolen')
            ->withTimestamps();
    }

    // Relación con los logros 
    public function achievements()
    {
        return $this->belongsToMany(Achievement::class, 'achievement_user')
            ->withPivot('unlocked_at')
            ->withTimestamps();
    }

    // Relación directa con el uso de cartas
    public function cardUsages()
    {
        return $this->hasMany(GameCardUsage::class);
    }

    /**
     * Indica si el usuario se registró mediante OAuth comprobando si tiene cuentas vinculadas.
     */
    public function isOAuthUser(): bool
    {
        return $this->socialAccounts()->exists();
    }

    /**
     * Personaje del jugador. Quien no lo ha editado tiene el que le toca por su id,
     * así que nunca es nulo (si se eligen columnas, hay que pedir 'id' y 'look').
     */
    protected function look(): Attribute
    {
        return Attribute::make(
            get: fn(?string $value) => CharacterLook::decode($value) ?? CharacterLook::forId((int) $this->id),
            set: fn(?array $value) => $value === null ? null : json_encode($value),
        );
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password'          => 'hashed',
            'is_guest'          => 'boolean',
            'suspended_at'       => 'datetime',
            'suspended_until'    => 'datetime',
            'last_seen_at'       => 'datetime',
            'name_reviewed_at'   => 'datetime',
        ];
    }

    /**
     * Marca los cambios de nombre para la revisión de la administración.
     * Los campos de moderación no están en $fillable: solo se tocan desde el servidor.
     */
    protected static function booted(): void
    {
        static::updating(function (User $user) {
            if ($user->isDirty('username') && !$user->isDirty('name_reviewed_at')) {
                $user->name_reviewed_at = null;
            }
        });
    }

    /**
     * Invalida todas las sesiones abiertas y los «recordarme» de la cuenta.
     */
    public function closeSessions(): void
    {
        $this->forceFill([
            'session_version' => (int) ($this->session_version ?? 1) + 1,
            'remember_token'  => Str::random(60),
        ])->save();
    }

    /**
     * La suspensión está activa si tiene fecha de inicio y no ha terminado
     * (sin fecha de fin = para siempre).
     */
    public function isSuspended(): bool
    {
        return $this->suspended_at !== null
            && ($this->suspended_until === null || $this->suspended_until->isFuture());
    }

    /**
     * Mensaje que ve el usuario suspendido al intentar entrar.
     */
    public function suspensionMessage(): string
    {
        return implode(' ', array_filter([
            $this->suspended_until
                ? __('auth.suspended_until', ['date' => $this->suspended_until->timezone('Europe/Madrid')->format('d/m/Y H:i')])
                : __('auth.suspended_forever'),
            $this->suspension_reason ? __('auth.suspension_reason', ['reason' => $this->suspension_reason]) : null,
        ]));
    }


    /**
     * Amigos donde yo envié la solicitud aceptada
     */
    public function friendsOfMine()
    {
        return $this->belongsToMany(User::class, 'friendships', 'sender_id', 'receiver_id')
            ->wherePivot('status', 'accepted')
            ->withTimestamps();
    }

    /**
     * Amigos donde yo recibí la solicitud aceptada
     */
    public function friendOf()
    {
        return $this->belongsToMany(User::class, 'friendships', 'receiver_id', 'sender_id')
            ->wherePivot('status', 'accepted')
            ->withTimestamps();
    }


    /**
     * Helper no-eager: útil en servicios cuando ya están cargadas ambas relaciones
     */
    public function getFriends(): \Illuminate\Support\Collection
    {
        return $this->friendsOfMine->merge($this->friendOf)->unique('id');
    }

    /**
     * Solicitudes que este usuario ha enviado
     */
    public function sentFriendRequests()
    {
        return $this->hasMany(Friendship::class, 'sender_id');
    }

    /** 
     *  Solicitudes que este usuario ha recibido
     */
    public function receivedFriendRequests()
    {
        return $this->hasMany(Friendship::class, 'receiver_id');
    }

    /**
     * Helper: comprueba si ya existe alguna relación con otro usuario
     */
    public function friendshipWith(User $user): ?Friendship
    {
        return Friendship::where(function ($q) use ($user) {
            $q->where('sender_id', $this->id)->where('receiver_id', $user->id);
        })->orWhere(function ($q) use ($user) {
            $q->where('sender_id', $user->id)->where('receiver_id', $this->id);
        })->first();
    }

    public function discoveredCards()
    {
        return $this->hasMany(UserDiscoveredCard::class);
    }
}
