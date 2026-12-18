<?php

use App\Exceptions\GameException;
use App\Exceptions\RoomException;
use App\Exceptions\UserException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        channels: __DIR__ . '/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {

        $middleware->statefulApi();

        // Detrás del proxy inverso: usar la IP real del cliente (afecta al límite de peticiones)
        $middleware->trustProxies(at: ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16']);

        $middleware->web(append: [
            \Illuminate\Http\Middleware\HandleCors::class,
        ]);
        $middleware->api(append: [
            \Illuminate\Http\Middleware\HandleCors::class,
        ]);
        $middleware->preventRequestForgery(except: [
            'broadcasting/auth',
            'api/v1/rooms/*/leave', // Cubierto por game_token validado en Redis
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {

        $exceptions->dontReport([
            RoomException::class,
            GameException::class,
            UserException::class
        ]);
    })->create();
