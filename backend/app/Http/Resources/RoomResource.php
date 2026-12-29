<?php
// app/Http/Resources/RoomResource.php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Services\Game\Engine\ExperienceService;
use App\Support\CastHelper;
use App\Support\SoloRoom;

class RoomResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $room = $this->resource;
        $people = SoloRoom::countPeople(array_column($room['players'] ?? [], 'id'));

        return [
            'room_id'     => $room['room_id'],
            'name'        => $room['name'] ?? __('common.sala_sin_nombre'),
            'max_players' => (int) ($room['max_players'] ?? 6),
            'turn_timeout' => (int) ($room['turn_timeout'] ?? 80),
            'owner_id'    => (string) ($room['owner_id'] ?? ''),
            'owner_name'  => $room['owner_name'] ?? 'Desconocido',
            'status'      => $room['status'] ?? 'waiting',

            'is_private'  => CastHelper::toBool($room['is_private'] ?? 0),
            'is_debug'    => CastHelper::toBool($room['is_debug'] ?? 0),

            // Si cualquiera puede invitar a sus amigos o solo quien lidera
            'can_invite'  => CastHelper::toBool($room['can_invite'] ?? 1),

            // Parte de la experiencia que daría la partida con las personas que hay ahora
            'xp_share'    => ExperienceService::shareFor($people),

            // Los jugadores vienen formateados del servicio
            'players'     => array_map(function ($player) {
                return [
                    'id'     => (string) $player['id'],
                    'name'   => $player['name'],
                    'look'   => $player['look'] ?? null,
                    'level'  => (int) ($player['level'] ?? 1),
                    'is_bot' => SoloRoom::isBotId($player['id']),
                ];
            }, $room['players'] ?? []),
        ];
    }
}
