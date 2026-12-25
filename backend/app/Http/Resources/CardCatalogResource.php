<?php

namespace App\Http\Resources;

use App\Support\CardTexts;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CardCatalogResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        $card = $this->resource;
        $texts = CardTexts::of((int) ($card['id'] ?? 0));

        return [
            'id'           => $card['id'] ?? 0,
            'type'         => $card['type'] ?? 'default',
            'target'       => $card['target'] ?? 'none',
            'base_name'    => $card['base_name'] ?? 'Desconocida',
            'display_name' => $texts['name'],
            'description'  => $texts['description'],
            'lore'         => $texts['lore'],
            'icons'        => $card['icons'] ?? [],
            'image_path'   => $card['image'] ?? null,
        ];
    }
}
