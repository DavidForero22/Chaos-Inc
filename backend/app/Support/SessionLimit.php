<?php
// app/Support/SessionLimit.php

namespace App\Support;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cookie;

/**
 * Hasta cuándo vale una sesión, aunque se use sin parar. Con «recordarme», la fecha viaja en una
 * cookie firmada: volver a abrir la sesión no la alarga, y sin ella «recordarme» no sirve.
 */
final class SessionLimit
{
    public const COOKIE = 'remember_until';

    /** Al iniciar sesión, o cuando «recordarme» la vuelve a abrir */
    public static function start(User $user, bool $remember): void
    {
        $guard = Auth::guard('web');

        // La marca de «recordarme» dura toda la petición: un inicio de sesión posterior en ella es normal
        if ($guard->viaRemember() && !request()->attributes->get(self::COOKIE)) {
            request()->attributes->set(self::COOKIE, true);
            $until = self::fromCookie($user);
            if ($until <= now()->timestamp) {
                $guard->logoutCurrentDevice();
                return;
            }
        } else {
            $minutes = (int) config($remember ? 'auth.guards.web.remember' : 'session.absolute_lifetime');
            $until   = now()->addMinutes($minutes)->timestamp;
            if ($remember) {
                Cookie::queue(self::COOKIE, $until . '|' . self::sign($until, $user), $minutes);
            }
        }

        session()->put([
            'session_expires_at' => $until,
            // Con qué versión de la cuenta se abrió (ver User::closeSessions)
            'session_version'    => (int) ($user->session_version ?? 1),
        ]);
    }

    /** Falso si ha caducado o se cerró desde otro dispositivo o por un cambio de contraseña */
    public static function allows(Request $request, User $user): bool
    {
        if (!$request->hasSession()) {
            return true;
        }

        $version = $request->session()->get('session_version');
        $until   = $request->session()->get('session_expires_at');

        return ($version === null || (int) $version === (int) $user->session_version)
            && ($until === null || $until > now()->timestamp);
    }

    private static function fromCookie(User $user): int
    {
        $cookie = request()->cookie(self::COOKIE);
        [$until, $signature] = array_pad(explode('|', is_string($cookie) ? $cookie : '', 2), 2, '');

        return hash_equals(self::sign((int) $until, $user), $signature) ? (int) $until : 0;
    }

    private static function sign(int $until, User $user): string
    {
        return hash_hmac('sha256', "remember-until|{$until}|{$user->id}|" . (int) ($user->session_version ?? 1), config('app.key'));
    }
}
