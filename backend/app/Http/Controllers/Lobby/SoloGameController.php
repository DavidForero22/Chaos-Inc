<?php
// app/Http/Controllers/Lobby/SoloGameController.php

namespace App\Http\Controllers\Lobby;

use App\Http\Controllers\Controller;
use App\Services\Game\Bots\SoloGameService;
use App\Services\Game\LiveGameService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Redis;
use Illuminate\Validation\Rule;

/** Partidas contra bots. También pueden jugarlas los invitados */
class SoloGameController extends Controller
{
    use ReadsGameToken;

    public function __construct(
        private readonly SoloGameService $soloGame,
        private readonly LiveGameService $liveGame,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['players' => ['required', 'integer', Rule::in([5, 6])]]);

        return response()->json($this->soloGame->start($request->user(), (int) $data['players']), 201);
    }

    /** Lo que la persona le pide a la mesa: que empiece, que vaya deprisa o que acabe */
    public function pace(Request $request, string $id): JsonResponse
    {
        $token    = $this->gameToken($request);
        $playerId = $token ? Redis::get("room:{$id}:token:{$token}") : null;

        if (!$playerId) {
            return response()->json(['error' => __('game.token_no_autorizado_caducado')], 401);
        }

        $data = $request->validate(['pace' => ['required', Rule::in(['begin', 'fast', 'end'])]]);

        match ($data['pace']) {
            'begin' => $this->soloGame->begin($id),
            'fast'  => $this->soloGame->hurry($id, $playerId, toTheEnd: false),
            'end'   => $this->soloGame->hurry($id, $playerId, toTheEnd: true),
        };

        return response()->json($this->liveGame->getPlayerData($id, $playerId));
    }
}
