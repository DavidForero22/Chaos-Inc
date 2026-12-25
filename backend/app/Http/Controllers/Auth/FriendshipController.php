<?php
// app/Http/Controllers/FriendshipController.php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Resources\FriendRequestResource;
use App\Models\User;
use App\Services\Auth\FriendshipService;
use App\Services\Game\Engine\AchievementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FriendshipController extends Controller
{
    public function __construct(
        private FriendshipService $friendshipService,
        private AchievementService $achievementService,
    ) {}

    /** Amigos confirmados */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user()->load(['friendsOfMine', 'friendOf']);
        $friends = $user->getFriends();

        return response()->json([
            'data' => $friends->map(fn($f) => [
                'id'       => $f->id,
                'username' => $f->username,
                'look'     => $f->look,
                'totalXp'  => $f->total_xp,
            ])
        ]);
    }

    /** Solicitudes recibidas pendientes */
    public function pendingReceived(Request $request): JsonResponse
    {
        $requests = $request->user()
            ->receivedFriendRequests()
            ->where('status', 'pending')
            ->with('sender')
            ->get();

        return response()->json([
            'data' => FriendRequestResource::collection($requests)
        ]);
    }

    /** Solicitudes enviadas pendientes */
    public function pendingSent(Request $request): JsonResponse
    {
        $requests = $request->user()
            ->sentFriendRequests()
            ->where('status', 'pending')
            ->with('receiver')
            ->get();

        return response()->json([
            'data' => FriendRequestResource::collection($requests)
        ]);
    }

    /** Enviar solicitud */
    public function sendRequest(Request $request, User $user): JsonResponse
    {
        $result = $this->friendshipService->sendRequest($request->user(), $user);

        return isset($result['error'])
            ? response()->json(['message' => $result['error']], $result['status'])
            : response()->json(['data' => $result['data']], $result['status']);
    }

    /** Aceptar solicitud */
    public function accept(Request $request, User $user): JsonResponse
    {
        $result = $this->friendshipService->acceptRequest($request->user(), $user);

        // Quien envió la solicitud recibe el suyo la próxima vez que entre en la web
        return isset($result['error'])
            ? response()->json(['message' => $result['error']], $result['status'])
            : response()->json([
                'data'            => $result['data'],
                'newAchievements' => $this->achievementService->evaluateProgressAchievements($request->user()),
            ]);
    }

    /** Rechazar solicitud */
    public function reject(Request $request, User $user): JsonResponse
    {
        $result = $this->friendshipService->rejectRequest($request->user(), $user);

        return isset($result['error'])
            ? response()->json(['message' => $result['error']], $result['status'])
            : response()->json(['data' => $result['data']]);
    }

    /** Eliminar amigo o cancelar solicitud */
    public function remove(Request $request, User $user): JsonResponse
    {
        $result = $this->friendshipService->removeFriend($request->user(), $user);

        return isset($result['error'])
            ? response()->json(['message' => $result['error']], $result['status'])
            : response()->json(['message' => __('friends.relacion_eliminada_correctamente')]);
    }

    /**
     * Cancelar una solicitud enviada (solo si está pendiente y eres el remitente)
     */
    public function cancel(Request $request, User $user): JsonResponse
    {
        $result = $this->friendshipService->cancelRequest($request->user(), $user);

        return isset($result['error'])
            ? response()->json(['message' => $result['error']], $result['status'])
            : response()->json(['message' => __('friends.solicitud_cancelada_correctamente')], $result['status']);
    }
}
