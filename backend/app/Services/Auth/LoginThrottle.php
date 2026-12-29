<?php
// app/Services/Auth/LoginThrottle.php

namespace App\Services\Auth;

use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

/**
 * Contraseñas falladas por cuenta, vengan de la IP que vengan (el límite por IP está en AppServiceProvider).
 * El navegador que ya entró en la cuenta lleva su propio recuento: así, quien falla a propósito
 * con el correo de otra persona no le impide entrar desde donde siempre.
 */
class LoginThrottle
{
    public const COOKIE = 'known_device';

    private const MAX_FAILURES = 10;
    private const WINDOW = 15 * 60;
    private const COOKIE_MINUTES = 90 * 24 * 60;

    /** Apunta el intento antes de comprobar la contraseña. Devuelve la clave para succeeded() */
    public function attempt(string $email): string
    {
        $account = $this->account($email);
        $device  = $this->knownDevice($account);
        $key     = 'login:' . $account . ($device ? ":{$device}" : '');

        // La caché de archivos no suma de forma atómica: sin turno, los intentos simultáneos no contarían
        $failures = Cache::lock("{$key}:lock", 5)->block(5, fn() => RateLimiter::hit($key, self::WINDOW));

        if ($failures > self::MAX_FAILURES) {
            $seconds = max(1, RateLimiter::availableIn($key));

            throw new HttpResponseException(response()->json([
                'errorType' => 'LOGIN_LOCKED',
                'message'   => __('auth.demasiados_intentos_cuenta', ['minutes' => (int) ceil($seconds / 60)]),
            ], 429, ['Retry-After' => $seconds]));
        }

        return $key;
    }

    /** La contraseña era correcta: no cuenta como fallo, y este navegador queda como conocido */
    public function succeeded(string $key, string $email): void
    {
        RateLimiter::decrement($key, self::WINDOW);

        $device = Str::random(32);
        Cookie::queue(self::COOKIE, $device . '|' . $this->sign($device, $this->account($email)), self::COOKIE_MINUTES);
    }

    /**
     * Por id si la cuenta existe: MySQL no distingue tildes ni mayúsculas, y con el texto
     * bastaría escribir el correo de otra forma para empezar de cero.
     */
    private function account(string $email): string
    {
        $id = User::where('email', $email)->value('id');

        return hash('sha256', $id ? "id:{$id}" : 'email:' . Str::lower(Str::ascii($email)));
    }

    private function knownDevice(string $account): ?string
    {
        $cookie = request()->cookie(self::COOKIE);
        [$device, $signature] = array_pad(explode('|', is_string($cookie) ? $cookie : '', 2), 2, '');

        return $device !== '' && hash_equals($this->sign($device, $account), $signature) ? $device : null;
    }

    private function sign(string $device, string $account): string
    {
        return hash_hmac('sha256', "known-device|{$device}|{$account}", config('app.key'));
    }
}
