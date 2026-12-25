<?php

use App\Exceptions\GameException;
use App\Exceptions\RoomException;
use App\Exceptions\UserException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        channels: __DIR__ . '/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {

        // Antes que nada: los mensajes de error también van en el idioma de quien pregunta
        $middleware->prepend(\App\Http\Middleware\SetLocale::class);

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

        // El mensaje de Laravel está en inglés y nombra clases internas
        $exceptions->render(fn(NotFoundHttpException $e, Request $request) => $e->getPrevious() instanceof ModelNotFoundException && $request->expectsJson()
            ? response()->json(['message' => __('common.no_encontrado')], 404)
            : null);
    })->create();
