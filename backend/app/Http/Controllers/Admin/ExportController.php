<?php
// app/Http/Controllers/Admin/ExportController.php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\AuditService;
use App\Services\Admin\ExportService;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Descarga de listados en CSV.
 */
class ExportController extends Controller
{
    public function __construct(
        protected ExportService $export,
        protected AuditService $audit,
    ) {}

    public function users(Request $request): StreamedResponse
    {
        $filters = $this->textFilters($request, ['search', 'role', 'status']);
        $this->audit->log($request->user(), 'export.users', null, null, null, $filters);

        return $this->export->users($filters);
    }

    public function games(Request $request): StreamedResponse
    {
        $filters = $this->textFilters($request, ['winner', 'players']);
        $this->audit->log($request->user(), 'export.games', null, null, null, $filters);

        return $this->export->games($filters);
    }
}
