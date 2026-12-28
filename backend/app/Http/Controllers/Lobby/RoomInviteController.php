<?php
// app/Http/Controllers/Lobby/RoomInviteController.php

namespace App\Http\Controllers\Lobby;

use App\Http\Controllers\Controller;
use App\Http\Resources\FriendRequestResource;
use App\Models\User;
use App\Services\Lobby\RoomInviteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Invitar a los amigos a una sala y el buzón donde se reciben */
class RoomInviteController extends Controller
{
    /** Solicitudes de amistad que caben en el buzón; las demás se ven en el perfil */
    private const REQUESTS_SHOWN = 20;

    public function __construct(private readonly RoomInviteService $invites) {}

    public function index(Request $request, string $id): JsonResponse
    {
        return response()->json(['data' => $this->invites->pending($id, $request->user())]);
    }

    public function friends(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'search' => 'nullable|string|max:50',
            'page'   => 'sometimes|integer|min:1|max:1000',
        ]);

        return response()->json($this->invites->friends($id, $request->user(), $data['search'] ?? '', (int) ($data['page'] ?? 1)));
    }

    public function store(Request $request, string $id, User $user): JsonResponse
    {
        $this->invites->invite($id, $request->user(), $user);

        return response()->json(['message' => 'Invite sent.'], 201);
    }

    public function destroy(Request $request, string $id, string $user): JsonResponse
    {
        $this->invites->cancel($id, $request->user(), $user);

        return response()->json(['message' => 'Invite withdrawn.']);
    }

    /** El buzón: invitaciones que siguen valiendo y solicitudes de amistad sin contestar */
    public function inbox(Request $request): JsonResponse
    {
        $requests = $request->user()->receivedFriendRequests()->where('status', 'pending');

        return response()->json([
            'invites'       => $this->invites->inbox($request->user()),
            'requests'      => FriendRequestResource::collection((clone $requests)->with('sender')->latest('id')->limit(self::REQUESTS_SHOWN)->get()),
            'request_count' => $requests->count(),
        ]);
    }

    public function decline(Request $request, string $id): JsonResponse
    {
        $this->invites->decline($id, $request->user());

        return response()->json(['message' => 'Invite declined.']);
    }
}
