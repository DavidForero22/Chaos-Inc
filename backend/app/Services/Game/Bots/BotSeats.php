<?php
// app/Services/Game/Bots/BotSeats.php

namespace App\Services\Game\Bots;

use App\Support\CharacterLook;
use App\Support\SoloRoom;
use Illuminate\Support\Facades\Redis;

/**
 * Sienta y levanta a los bots de una sala que aún no ha empezado. Llevan números negativos: el motor
 * trabaja con números y así no coinciden con ninguna cuenta.
 */
class BotSeats
{
    /** @return string El número del bot que se ha sentado */
    public function add(string $roomId): string
    {
        $bots = $this->in($roomId);
        for ($n = 1; in_array("-{$n}", $bots, true); $n++);

        $look = CharacterLook::steel(CharacterLook::forId(random_int(1, PHP_INT_MAX >> 32)));

        Redis::hmset("room:{$roomId}:player:-{$n}:info", [
            'username' => $this->freeName($roomId, $look['gender']),
            'user_id'  => '',
            'look'     => json_encode($look),
            'is_bot'   => 1,
            'temper'   => $this->rarestTemper($roomId, $bots),
        ]);
        Redis::expire("room:{$roomId}:player:-{$n}:info", 86400);
        Redis::sadd("room:{$roomId}:players", "-{$n}");
        Redis::hset("room:{$roomId}:info", 'has_bots', 1);

        return "-{$n}";
    }

    public function remove(string $roomId, string $botId): void
    {
        Redis::srem("room:{$roomId}:players", $botId);
        Redis::del("room:{$roomId}:player:{$botId}:info");

        if (!$this->in($roomId)) {
            Redis::hset("room:{$roomId}:info", 'has_bots', 0);
        }
    }

    /** Si quien acaba de entrar se llama como un bot, el que cambia de nombre es el bot */
    public function yieldName(string $roomId, string $name): void
    {
        foreach ($this->in($roomId) as $botId) {
            $key = "room:{$roomId}:player:{$botId}:info";

            if (mb_strtolower((string) Redis::hget($key, 'username')) === mb_strtolower($name)) {
                $look = CharacterLook::decode(Redis::hget($key, 'look'));
                Redis::hset($key, 'username', $this->freeName($roomId, $look['gender']));
            }
        }
    }

    /** @return string[] Los bots de la sala, del primero al último que se sentó */
    public function in(string $roomId): array
    {
        $bots = array_values(array_filter(Redis::smembers("room:{$roomId}:players"), SoloRoom::isBotId(...)));
        rsort($bots, SORT_NUMERIC);

        return array_map('strval', $bots);
    }

    /** Un nombre que vaya con el personaje y que no lleve nadie en la sala */
    private function freeName(string $roomId, string $gender): string
    {
        $taken = array_map(
            fn($id) => mb_strtolower((string) Redis::hget("room:{$roomId}:player:{$id}:info", 'username')),
            Redis::smembers("room:{$roomId}:players")
        );

        return collect(config("game.bots.names.{$gender}"))->reject(fn($name) => in_array(mb_strtolower($name), $taken, true))->random();
    }

    /** El carácter menos visto en la mesa, para que no salgan todos iguales */
    private function rarestTemper(string $roomId, array $bots): string
    {
        $seen = array_count_values(array_map(fn($id) => (string) Redis::hget("room:{$roomId}:player:{$id}:info", 'temper'), $bots));

        return collect(array_keys(config('game.bots.tempers')))->shuffle()->sortBy(fn($temper) => $seen[$temper] ?? 0)->first();
    }
}
