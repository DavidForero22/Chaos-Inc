<?php
// app/Providers/AppServiceProvider.php

namespace App\Providers;

use App\Events\RoomStateUpdated;
use App\Services\Game\Bots\BotDirector;
use App\Support\SessionLimit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\ServiceProvider;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Auth\Events\Login;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use SocialiteProviders\Manager\SocialiteWasCalled;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Relaciones que se consultan una a una dentro de un bucle: las pruebas fallan y en
        // desarrollo queda un aviso en el log. En producción no se comprueba
        Model::preventLazyLoading(!$this->app->isProduction());
        if (!$this->app->runningUnitTests()) {
            Model::handleLazyLoadingViolationUsing(fn(Model $model, string $relation) => Log::warning(
                "Consulta repetida: falta cargar «{$relation}» de " . $model::class . ' con with() o load()'
            ));
        }

        Request::macro('shouldLog', function () {
            return !str_contains($this->path(), 'api/v1/rooms')
                || $this->isMethod('POST');
        });

        // Límite general para la API (Navegación normal)
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(50)->by($request->user()?->id ?: $request->ip());
        });

        // Límite estricto para Autenticación (Previene fuerza bruta y bots)
        RateLimiter::for('auth', function (Request $request) {
            return Limit::perMinute(10)->by($request->ip());
        });

        // Límite generoso para el juego (Evita spam masivo, pero permite jugar fluido)
        RateLimiter::for('game-actions', function (Request $request) {
            // La clave la decide el servidor: nunca una cabecera que el cliente pueda cambiar
            $who = $request->user()?->id ?? $request->ip();

            return [
                // Pedir la mesa va aparte: con los bots a cámara rápida cambia casi cada segundo
                $request->is('*/sync') ? Limit::perMinute(90)->by("sync:{$who}") : Limit::perMinute(60)->by("user:{$who}"),
                // Techo por IP: crear muchos invitados no multiplica los intentos
                Limit::perMinute(600)->by('ip:' . $request->ip()),
            ];
        });

        // Cada sesión recuerda con qué versión de la cuenta se abrió y cuándo caduca (ver EnsureAccountActive)
        Event::listen(Login::class, function (Login $event) {
            if (request()->hasSession()) {
                SessionLimit::start($event->user, $event->remember);
            }
        });

        // Las mesas con bots: cada cambio les hace mirar si les toca jugar
        Event::listen(RoomStateUpdated::class, [BotDirector::class, 'onTableChanged']);

        Event::listen(SocialiteWasCalled::class, function (SocialiteWasCalled $event) {
            $event->extendSocialite('discord', \SocialiteProviders\Discord\Provider::class);
        });
    }
}
