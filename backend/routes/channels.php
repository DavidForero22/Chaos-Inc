<?php
// routes/channels.php

use App\Http\Middleware\EnsureAccountActive;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Redis;

Broadcast::routes(['middleware' => ['api', 'auth:sanctum', EnsureAccountActive::class]]);

// Canal de usuario por defecto de Laravel
Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('room.{roomId}', function ($user, $roomId) {
    // Solo quien ha entrado en la sala (en las privadas, con su contraseña)
    if (!Redis::sismember("room:{$roomId}:players", (string) $user->id)) {
        return false;
    }

    return [
        'id' => $user->id,
        'username' => $user->username,
    ];
});

Broadcast::channel('users.{id}', function ($user, $id) {
    // Solo puedes suscribirte a tu propio canal
    return (int) $user->id === (int) $id;
});
