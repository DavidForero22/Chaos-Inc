<?php
// app/Helpers/CardHelper.php 
namespace App\Support;

use App\Exceptions\GameException;
use Illuminate\Support\Facades\Redis;

class CardHelper
{
    public static function formatCard(array $card, bool $isDiscovered, int $timesPlayed = 0, ?string $discoveredAt = null): array
    {
        // De las no descubiertas solo se revela el tipo y la categoría, para poder filtrarlas
        if (!$isDiscovered) {
            return [
                'id'            => $card['id'],
                'display_name'  => '???',
                'description'   => null,
                'lore'          => null,
                'image_path'    => null,
                'type'          => $card['type'] ?? 'default',
                'is_discovered' => false,
                'times_played'  => 0,
                'category'      => $card['category'] ?? 'normal',
                'discovered_at' => null,
            ];
        }

        $texts = CardTexts::of((int) $card['id']);

        return [
            'id'           => $card['id'],
            'type'         => $card['type'] ?? 'default',
            'target'       => $card['target'] ?? 'none',
            'base_name'    => $card['base_name'] ?? 'Desconocida',
            'display_name' => $texts['name'],
            'description'  => $texts['description'],
            'lore'         => $texts['lore'],
            'icons'        => $card['icons'] ?? [],
            'image_path'   => $card['image'] ?? null,
            'is_discovered' => true,
            'times_played'  => $timesPlayed,
            'category'      => $card['category'] ?? 'normal',
            'discovered_at' => $discoveredAt,
        ];
    }

    public static function checkSacrificeCardExists(string $roomId, int $playerId, ?string $sacrificeCardId): void
    {
        if (!$sacrificeCardId) {
            throw new GameException(GameException::INVALID_ACTION, __('game.debes_sacrificar_carta_usar'), 422);
        }
        $handKey = "room:{$roomId}:player:{$playerId}:hand";
        $cards = collect(json_decode(Redis::get($handKey) ?: '[]', true));
        if (!$cards->contains('id', $sacrificeCardId)) {
            throw new GameException(GameException::CARD_NOT_IN_HAND, __('game.carta_sacrificar_no_esta'), 422);
        }
    }
}
