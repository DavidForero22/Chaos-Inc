<?php
// app/Http/Middleware/BlockDuringMaintenance.php

namespace App\Http\Middleware;

use App\Models\Setting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * En modo mantenimiento no se pueden crear salas ni entrar en ellas
 * (las partidas en curso siguen). Los administradores no se ven afectados.
 */
class BlockDuringMaintenance
{
    public function handle(Request $request, Closure $next): Response
    {
        if (Setting::getValue('maintenance') === '1' && $request->user()?->role !== 'admin') {
            return response()->json([
                'errorType' => 'MAINTENANCE',
                'message'   => Setting::getValue('maintenance_message')
                    ?: 'Estamos haciendo mantenimiento. Vuelve a intentarlo en unos minutos.',
            ], 503);
        }

        return $next($request);
    }
}
