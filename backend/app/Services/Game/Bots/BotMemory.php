<?php
// app/Services/Game/Bots/BotMemory.php

namespace App\Services\Game\Bots;

use Illuminate\Support\Facades\Redis;

/**
 * Quién le ha hecho qué a quién, para que los bots saquen conclusiones. Solo guarda lo que
 * ha visto toda la mesa, así que es la misma memoria para todos.
 */
class BotMemory
{
    private const MAX_DEEDS = 150;

    /** Cartas que dicen algo de quien las usa contra otro */
    private const TELLING = [1, 4, 6, 9, 12, 17];

    public function remember(string $roomId, array $cardAction): void
    {
        ['card_id' => $card, 'source' => $from, 'target' => $to] = $cardAction;

        if (!in_array((int) $card, self::TELLING, true) || (string) $from === (string) $to) {
            return;
        }

        $deeds   = $this->deeds($roomId);
        $deeds[] = [
            'round' => (int) Redis::hget("room:{$roomId}:state", 'round_number'),
            'card'  => (int) $card,
            'from'  => (string) $from,
            'to'    => (string) $to,
        ];

        Redis::setex($this->key($roomId), 86400, json_encode(array_slice($deeds, -self::MAX_DEEDS)));
    }

    /** @return list<array{round: int, card: int, from: string, to: string}> */
    public function deeds(string $roomId): array
    {
        return json_decode(Redis::get($this->key($roomId)) ?: '[]', true) ?: [];
    }

    private function key(string $roomId): string
    {
        return "room:{$roomId}:deeds";
    }
}
