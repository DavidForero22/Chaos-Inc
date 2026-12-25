<?php
// app/Support/CardTexts.php

namespace App\Support;

/**
 * Nombre, descripción y texto de ambiente de las cartas en el idioma de la petición.
 * En Redis las cartas solo guardan su id: los textos se ponen al responder a cada jugador.
 */
class CardTexts
{
    /** @return array{name: string, description: string, lore: string} */
    public static function of(int $cardId): array
    {
        $texts = trans("cards.{$cardId}");

        return is_array($texts) ? $texts : ['name' => "#{$cardId}", 'description' => '', 'lore' => ''];
    }

    /** Las cartas de una mano, con sus textos */
    public static function fill(array $cards): array
    {
        return array_map(fn (array $card) => [...$card, ...self::of((int) $card['card_id'])], $cards);
    }
}
