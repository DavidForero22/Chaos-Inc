<?php
// app/Http/Controllers/Lobby/LiveRoomController.php

namespace App\Http\Controllers\Lobby;

use App\Http\Controllers\Controller;
use App\Http\Requests\Room\JoinRoomRequest;
use App\Http\Requests\Room\KickPlayerRequest;
use App\Jobs\ProcessDisconnectionJob;
use App\Services\Lobby\LiveRoomService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;

class LiveRoomController extends Controller
{
    use ReadsGameToken;

    protected $liveRoomService;

    public function __construct(LiveRoomService $liveRoomService)
    {
        $this->liveRoomService = $liveRoomService;
    }

    public function join(JoinRoomRequest $request, $id)
    {
        $user = $request->user();

        $result = $this->liveRoomService->joinRoom(
            $id,
            (string) $user->id,
            $user->username,
            $request->input('password')
        );

        return response()->json($result, 200);
    }

    public function leave(Request $request, $id)
    {
        $gameToken = $this->gameToken($request);

        $playerIdFromRedis = $gameToken
            ? Redis::get("room:{$id}:token:{$gameToken}")
            : null;

        if ($playerIdFromRedis) {
            $playerId = $playerIdFromRedis;
        } else {
            $user = $request->user();
            if (!$user) {
                return response()->json(['error' => 'Unauthenticated.'], 401);
            }
            $playerId = (string) $user->id;
        }

        // El servicio se encarga de buscar el nombre para el Log interno si lo necesita
        $this->liveRoomService->leaveRoom($id, $playerId);

        $roomStatus = Redis::hget("room:{$id}:state", "status");
        if ($roomStatus !== 'in_game') {
            Redis::del("room:{$id}:token:{$gameToken}");
        }

        return response()->json(['message' => 'Action processed successfully.'], 200);
    }

    public function kick(KickPlayerRequest $request, $id)
    {
        $user = $request->user();
        $gameToken = $this->gameToken($request);

        $adminIdFromRedis = Redis::get("room:{$id}:token:{$gameToken}");

        if (!$adminIdFromRedis || (string) $adminIdFromRedis !== (string) $user->id) {
            return response()->json(['error' => 'Unauthorized action.'], 403);
        }

        $playerToKickId = $request->input('player_to_kick_id');

        $this->liveRoomService->kickPlayer($id, (string) $user->id, (string) $playerToKickId);

        return response()->json(['message' => 'Player kicked successfully.'], 200);
    }

    public function addBot(Request $request, string $id): JsonResponse
    {
        $this->liveRoomService->addBot($id, (string) $request->user()->id);

        return response()->json(['message' => 'Bot added.'], 201);
    }

    public function removeBot(Request $request, string $id, string $bot): JsonResponse
    {
        $this->liveRoomService->removeBot($id, (string) $request->user()->id, $bot);

        return response()->json(['message' => 'Bot removed.']);
    }

    public function reportDisconnect(string $roomId, Request $request)
    {
        $data = $request->validate(['disconnected_player_id' => 'required|integer']);
        $targetPlayerId = (string) $data['disconnected_player_id'];
        $playersKey = "room:{$roomId}:players";

        // Solo avisa quien está en la sala, y solo de alguien que también está
        if (!Redis::sismember($playersKey, (string) $request->user()->id) || !Redis::sismember($playersKey, $targetPlayerId)) {
            return response()->json(['status' => 'ignored', 'reason' => 'not_in_room']);
        }

        $disconnectKey = "room:{$roomId}:disconnecting:{$targetPlayerId}";

        // Si ya existe el lock, ignorar 
        if (Redis::exists($disconnectKey)) {
            return response()->json(['status' => 'ignored', 'reason' => 'already_processing']);
        }

        // Comprobar socket. Si Reverb no contesta no se sabe quién sigue conectado: no se echa a nadie
        try {
            $response = Broadcast::driver()->getPusher()->get_users_info("presence-room.{$roomId}");
            $isSocketAlive = collect($response->users ?? [])->contains('id', $targetPlayerId);
        } catch (\Exception $e) {
            Log::warning('LiveRoomController.php::reportDisconnect() - Reverb no responde.', ['message' => $e->getMessage()]);

            return response()->json(['status' => 'ignored', 'reason' => 'socket_status_unknown']);
        }

        if ($isSocketAlive) {
            return response()->json(['status' => 'ignored', 'reason' => 'player_still_connected']);
        }

        // Usar setnx para evitar race conditions
        if (Redis::setnx($disconnectKey, 'pending')) {
            Redis::expire($disconnectKey, 10);

            ProcessDisconnectionJob::dispatch($roomId, $targetPlayerId)
                ->delay(4); 
        }

        return response()->json(['status' => 'pending_grace_period']);
    }
}
