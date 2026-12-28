<?php
// app/Support/FriendPresence.php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;

/** Dónde está cada amigo ahora mismo: con la web abierta, en una sala, jugando o sin conexión */
class FriendPresence
{
    const ONLINE  = 'online';
    const HERE    = 'here';
    const IN_ROOM = 'in_room';
    const PLAYING = 'playing';
    const OFFLINE = 'offline';

    /** Si la conexión en directo no contesta, cuenta como conectado quien ha pasado por la web hace tan poco */
    private const RECENT_MINUTES = 10;

    /**
     * @param Collection<int, User> $users Con `id` y `last_seen_at`
     * @return array<int, string> Estado de cada uno, por su id
     */
    public function of(Collection $users, string $roomId): array
    {
        if ($users->isEmpty()) {
            return [];
        }

        $ids   = $users->pluck('id')->all();
        $rooms = array_combine($ids, Redis::pipeline(function ($pipe) use ($ids) {
            foreach ($ids as $id) {
                $pipe->get("player:{$id}:room");
            }
        }));

        // El estado de cada sala se pide una sola vez, aunque haya varios amigos en ella
        $states = [];
        foreach (array_unique(array_filter($rooms)) as $id) {
            $states[$id] = Redis::hget("room:{$id}:state", 'status');
        }

        $connected = $this->connectedIds();

        return $users->mapWithKeys(function (User $user) use ($rooms, $states, $roomId, $connected) {
            $room = $rooms[$user->id] ?: null;

            return [$user->id => match (true) {
                $room === $roomId                          => self::HERE,
                $room && $states[$room] === 'waiting'      => self::IN_ROOM,
                $room && $states[$room] === 'in_game'      => self::PLAYING,
                $connected
                    ? isset($connected[$user->id])
                    : $user->last_seen_at?->gt(now()->subMinutes(self::RECENT_MINUTES)) => self::ONLINE,
                default                                    => self::OFFLINE,
            }];
        })->all();
    }

    /** Quién tiene la web abierta: cada persona con cuenta escucha su propio canal. Null si no se puede saber */
    private function connectedIds(): ?array
    {
        // Al escribir en el buscador se pregunta varias veces seguidas
        $ids = Cache::remember('connected_users', 5, function () {
            try {
                $response = Broadcast::driver()->getPusher()->getChannels(['filter_by_prefix' => 'private-users.']);

                return array_map(
                    fn($channel) => (int) substr($channel, strlen('private-users.')),
                    array_keys((array) ($response->channels ?? []))
                );
            } catch (\Throwable $e) {
                Log::warning('FriendPresence - La conexión en directo no responde.', ['message' => $e->getMessage()]);

                return [];
            }
        });

        // Quien pregunta está conectado: una lista vacía es que no ha contestado
        return $ids ? array_flip($ids) : null;
    }
}
