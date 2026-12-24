<?php
// app/Http/Middleware/EnsureAccountActive.php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Corta la sesión de las cuentas suspendidas o cerradas en todos los dispositivos,
 * y apunta la última conexión.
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

        // Sesiones cerradas desde otro dispositivo o por un cambio de contraseña
        $version = $user && $request->hasSession() ? $request->session()->get('session_version') : null;
        if ($version !== null && (int) $version !== (int) $user->session_version) {
            // Solo esta sesión: logout() cambiaría el «recordarme» de las que siguen abiertas
            Auth::guard('web')->logoutCurrentDevice();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return response()->json(['message' => 'Tu sesión se ha cerrado. Vuelve a entrar.'], 401);
        }

        // Última conexión: como mucho una escritura cada 5 minutos por usuario
        if ($user && (!$user->last_seen_at || $user->last_seen_at->lt(now()->subMinutes(5)))) {
            $user->forceFill(['last_seen_at' => now()])->saveQuietly();
        }

        return $next($request);
    }
}
