<?php
// app/Http/Controllers/Admin/DashboardController.php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\AuditService;
use App\Services\Admin\ContentStatsService;
use App\Services\Admin\DashboardService;
use App\Services\Admin\RoomService;
use App\Services\Admin\SystemService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Sala de control: portada, salas en vivo, estado del sistema, cartas y logros.
 */
class DashboardController extends Controller
{
    public function __construct(
        protected DashboardService $dashboard,
        protected SystemService $system,
        protected ContentStatsService $content,
        protected RoomService $rooms,
        protected AuditService $audit,
    ) {}

    public function overview(Request $request): JsonResponse
    {
        $days = (int) $request->query('days', 7);
        if (!in_array($days, [7, 30], true)) {
            $days = 7;
        }

        return response()->json($this->dashboard->getOverview($days));
    }

    public function liveRooms(): JsonResponse
    {
        return response()->json(['data' => $this->dashboard->getLiveRooms()]);
    }

    /** Cierra una sala (en espera o en partida) y lo apunta en el registro */
    public function closeRoom(Request $request, string $id): JsonResponse
    {
        $room = collect($this->dashboard->getLiveRooms())->firstWhere('roomId', $id);
        if (!$room) {
            return response()->json(['message' => 'La sala ya no existe.'], 404);
        }

        $this->rooms->deleteRoom($id);

        $this->audit->log($request->user(), 'room.close', 'room', $id, $room['name'], [
            'status'  => $room['status'],
            'players' => array_column($room['players'], 'name'),
        ]);

        return response()->json(['message' => 'Sala cerrada.']);
    }

    public function system(): JsonResponse
    {
        return response()->json($this->system->status());
    }

    public function clearCache(Request $request): JsonResponse
    {
        $this->system->clearAnalyticsCache();
        $this->audit->log($request->user(), 'system.clear_cache');

        return response()->json(['message' => 'Caché de analíticas vaciada.']);
    }

    public function content(): JsonResponse
    {
        return response()->json($this->content->get());
    }
}
