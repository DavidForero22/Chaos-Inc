<?php
// app/Http/Controllers/Admin/AnnouncementController.php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Services\Admin\AnnouncementService;
use App\Services\Admin\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Avisos para todos y modo mantenimiento.
 */
class AnnouncementController extends Controller
{
    public function __construct(
        protected AnnouncementService $announcements,
        protected AuditService $audit,
    ) {}

    /** Público: aviso vigente y estado del mantenimiento */
    public function current(): JsonResponse
    {
        return response()->json($this->announcements->current());
    }

    public function index(): JsonResponse
    {
        return response()->json([
            'data'    => $this->announcements->history(),
            'current' => $this->announcements->current(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'message' => 'required|string|min:3|max:280',
            'level'   => 'required|in:info,warning',
            'hours'   => 'nullable|integer|in:1,6,24,72,168',
        ]);

        $a = $this->announcements->publish($request->user(), $data['message'], $data['level'], $data['hours'] ?? null);
        $this->audit->log($request->user(), 'announcement.publish', 'announcement', $a->id, $a->message, [
            'level' => $a->level,
            'hours' => $data['hours'] ?? null,
        ]);

        return response()->json(['message' => 'Aviso publicado.'], 201);
    }

    public function withdraw(Request $request, Announcement $announcement): JsonResponse
    {
        $this->announcements->withdraw($announcement);
        $this->audit->log($request->user(), 'announcement.withdraw', 'announcement', $announcement->id, $announcement->message);

        return response()->json(['message' => 'Aviso retirado.']);
    }

    public function maintenance(Request $request): JsonResponse
    {
        $data = $request->validate([
            'enabled' => 'required|boolean',
            'message' => 'nullable|string|max:280',
        ]);

        $this->announcements->setMaintenance($data['enabled'], $data['message'] ?? null);
        $this->audit->log($request->user(), $data['enabled'] ? 'maintenance.on' : 'maintenance.off', null, null, null, [
            'message' => $data['message'] ?? null,
        ]);

        return response()->json([
            'message' => $data['enabled'] ? 'Modo mantenimiento activado.' : 'Modo mantenimiento desactivado.',
        ]);
    }
}
