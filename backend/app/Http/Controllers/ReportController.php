<?php
// app/Http/Controllers/ReportController.php

namespace App\Http\Controllers;

use App\Models\PlayerReport;
use App\Services\Admin\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Un jugador denuncia a otro (desde su perfil o al terminar una partida).
 */
class ReportController extends Controller
{
    public function __construct(protected ReportService $reports) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'reported_user_id' => 'nullable|integer|exists:users,id',
            'reported_name'    => 'required_without:reported_user_id|nullable|string|max:255',
            'game_id'          => 'nullable|integer|exists:games,id',
            'room_id'          => 'nullable|string|max:16',
            'reason'           => ['required', Rule::in(PlayerReport::REASONS)],
            'comment'          => 'nullable|string|max:500',
        ]);

        $this->reports->create($request->user(), $data);

        return response()->json(['message' => __('common.denuncia_enviada_administracion_revisara')], 201);
    }
}
