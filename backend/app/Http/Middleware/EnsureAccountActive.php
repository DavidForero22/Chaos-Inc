<?php
// app/Http/Middleware/EnsureAccountActive.php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Corta la sesión de las cuentas suspendidas y apunta la última conexión.
 * La sesión va en una cookie, así que no se puede borrar desde el servidor:
 * por eso se comprueba en cada petición autenticada.
 */
class EnsureAccountActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->isSuspended()) {
            Auth::guard('web')->logout();
            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            return response()->json([
                'errorType' => 'ACCOUNT_SUSPENDED',
                'message'   => $user->suspensionMessage(),
            ], 403);
        }

        // Última conexión: como mucho una escritura cada 5 minutos por usuario
        if ($user && (!$user->last_seen_at || $user->last_seen_at->lt(now()->subMinutes(5)))) {
            $user->forceFill(['last_seen_at' => now()])->saveQuietly();
        }

        return $next($request);
    }
}
