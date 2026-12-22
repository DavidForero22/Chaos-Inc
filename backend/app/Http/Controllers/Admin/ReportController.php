<?php
// app/Http/Controllers/Admin/ReportController.php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PlayerReport;
use App\Services\Admin\AuditService;
use App\Services\Admin\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Denuncias: listado y resolución por la administración.
 */
class ReportController extends Controller
{
    public function __construct(
        protected ReportService $reports,
        protected AuditService $audit,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $page = $this->reports->paginate($request->only('status'));

        return response()->json([
            'data' => collect($page->items())->map(fn($r) => ReportService::toArray($r)),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'total'        => $page->total(),
            ],
        ]);
    }

    public function resolve(Request $request, PlayerReport $report): JsonResponse
    {
        $data = $request->validate([
            'status' => 'required|in:resolved,dismissed',
            'note'   => 'nullable|string|max:500',
        ]);

        $this->reports->resolve($report, $request->user(), $data['status'], $data['note'] ?? null);

        $this->audit->log($request->user(), "report.{$data['status']}", 'user', $report->reported_user_id, $report->reported_name, [
            'report' => $report->id,
            'reason' => $report->reason,
            'note'   => $data['note'] ?? null,
        ]);

        return response()->json(['message' => $data['status'] === 'resolved' ? 'Denuncia resuelta.' : 'Denuncia descartada.']);
    }
}
