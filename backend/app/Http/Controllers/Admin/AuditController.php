<?php
// app/Http/Controllers/Admin/AuditController.php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Registro de acciones de la administración.
 */
class AuditController extends Controller
{
    public function __construct(protected AuditService $audit) {}

    public function index(Request $request): JsonResponse
    {
        $page = $this->audit->paginate($this->textFilters($request, ['action', 'admin', 'target']));

        return response()->json([
            'data' => collect($page->items())->map(fn($a) => [
                'id'          => $a->id,
                'adminId'     => $a->admin_id,
                'adminName'   => $a->admin_name,
                'action'      => $a->action,
                'targetType'  => $a->target_type,
                'targetId'    => $a->target_id,
                'targetLabel' => $a->target_label,
                'details'     => $a->details,
                'at'          => $a->created_at->toIso8601String(),
            ]),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'total'        => $page->total(),
            ],
        ]);
    }
}
