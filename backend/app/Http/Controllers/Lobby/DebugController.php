<?php

namespace App\Http\Controllers\Lobby;

use App\Http\Controllers\Controller;
use App\Http\Requests\Game\DebugRequest;
use App\Services\Game\DebugService;
use App\Services\Game\LiveGameService;
use Illuminate\Http\JsonResponse;

class DebugController extends Controller
{
    public function __construct(
        private readonly DebugService $debugService,
        private readonly LiveGameService $liveGameService,
    ) {}

    public function handle(DebugRequest $request, string $id): JsonResponse
    {
        try {
            $results = $this->debugService->processDebugAction($id, $request->validated());
        } catch (\Exception $e) {
            $code = $e->getCode();
            $status = (is_numeric($code) && $code >= 400 && $code < 600)
                ? (int) $code
                : 422;

            return response()->json(['message' => $e->getMessage()], $status);
        }

        // Quien prueba recibe la mesa ya cambiada, igual que al jugar una carta.
        // Al terminar la partida no: su aviso llega por el socket, como siempre
        $gameState = $request->has('room_actions')
            ? null
            : $this->liveGameService->getPlayerData($id, (string) $request->user()->id);

        return response()->json([
            'results'    => $results,
            'game_state' => $gameState,
        ]);
    }
}
