<?php
// /routes/api.php

use App\Http\Controllers\Admin\AnalyticsController;
use App\Http\Controllers\Admin\AnnouncementController;
use App\Http\Controllers\Admin\AuditController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\ExportController;
use App\Http\Controllers\Admin\ModerationController;
use App\Http\Controllers\Admin\ReportController as AdminReportController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\Admin\GameController;
use App\Http\Controllers\Admin\RoomController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\FriendshipController;
use App\Http\Controllers\Auth\SocialAuthController;
use App\Http\Controllers\ShopController;
use App\Http\Controllers\Lobby\DebugController;
use App\Http\Controllers\Lobby\LiveGameController;
use App\Http\Controllers\Lobby\LiveRoomController;
use App\Http\Controllers\Lobby\RoomInviteController;
use App\Http\Controllers\Lobby\SoloGameController;
use App\Http\Middleware\BlockDuringMaintenance;
use App\Http\Middleware\EnsureAccountActive;
use App\Http\Middleware\IsAdmin;
use App\Http\Middleware\IsDebugRoom;
use App\Http\Middleware\SerializeRoom;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Ruta de check
|--------------------------------------------------------------------------
*/

Route::get('/health', function () {
    return response()->json(['status' => 'healthy', 'message' => 'Chaos Resources API is running'], 200);
});

/*
|--------------------------------------------------------------------------
| Rutas Públicas (No requieren estar logueado)
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {

    Broadcast::routes(['middleware' => ['auth:sanctum', EnsureAccountActive::class]]);

    // Rutas de autenticacion
    Route::middleware(['throttle:auth'])->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/guest-login', [AuthController::class, 'guestLogin']);
    });

    // Rutas publicas 
    Route::middleware(['throttle:api'])->group(function () {
        Route::get('/rooms', [RoomController::class, 'index']);
        Route::get('/rooms/{id}', [RoomController::class, 'show']);
        Route::get('/cards', [GameController::class, 'getCards']);
        Route::get('/leaderboard', [UserController::class, 'leaderboard']);
        Route::get('/announcements/current', [AnnouncementController::class, 'current']);
    });

    /*
    |--------------------------------------------------------------------------
    | Rutas Protegidas (Requieren token de Sanctum)
    |--------------------------------------------------------------------------
    */
    Route::middleware(['auth:sanctum', EnsureAccountActive::class])->group(function () {

        // ==========================================================
        // ESCUDO JUEGO: Rutas de juego y salas
        // ==========================================================
        Route::middleware(['throttle:game-actions'])->group(function () {
            Route::post('/rooms/{id}/join', [LiveRoomController::class, 'join'])->middleware([BlockDuringMaintenance::class, SerializeRoom::class]);
            Route::post('/rooms/{id}/leave', [LiveRoomController::class, 'leave'])->middleware(SerializeRoom::class);
            Route::post('/rooms/{id}/kick', [LiveRoomController::class, 'kick'])->middleware(SerializeRoom::class);
            Route::post('/rooms/{id}/bots', [LiveRoomController::class, 'addBot'])->middleware(SerializeRoom::class);
            Route::delete('/rooms/{id}/bots/{bot}', [LiveRoomController::class, 'removeBot'])->middleware(SerializeRoom::class);
            Route::post('/rooms', [RoomController::class, 'store'])->middleware(BlockDuringMaintenance::class);
            Route::put('/rooms/{id}', [RoomController::class, 'update'])->middleware(SerializeRoom::class);

            // Invitar a los amigos
            Route::get('/rooms/{id}/invites', [RoomInviteController::class, 'index']);
            Route::get('/rooms/{id}/invites/friends', [RoomInviteController::class, 'friends']);
            Route::post('/rooms/{id}/invites/{user}', [RoomInviteController::class, 'store'])->middleware([BlockDuringMaintenance::class, SerializeRoom::class]);
            Route::delete('/rooms/{id}/invites/{user}', [RoomInviteController::class, 'destroy'])->middleware(SerializeRoom::class);
            Route::get('/me/inbox', [RoomInviteController::class, 'inbox']);
            Route::post('/me/invites/{id}/decline', [RoomInviteController::class, 'decline'])->middleware(SerializeRoom::class);

            // Contra bots
            Route::post('/solo', [SoloGameController::class, 'store'])->middleware(BlockDuringMaintenance::class);
            Route::post('/rooms/{id}/pace', [SoloGameController::class, 'pace'])->middleware(SerializeRoom::class);

            Route::post('/rooms/{id}/start', [LiveGameController::class, 'start'])->middleware(SerializeRoom::class);
            Route::post('/rooms/{id}/sync', [LiveGameController::class, 'sync']);
            Route::post('/rooms/{id}/action', [LiveGameController::class, 'action'])->middleware(SerializeRoom::class);
            Route::post('/rooms/{id}/end-turn', [LiveGameController::class, 'endTurn'])->middleware(SerializeRoom::class);

            Route::post('/rooms/{id}/react', [LiveGameController::class, 'react'])->middleware(SerializeRoom::class);
            Route::post('/rooms/{id}/react-discard', [LiveGameController::class, 'reactDiscard'])->middleware(SerializeRoom::class);
            Route::post('/rooms/{id}/discard', [LiveGameController::class, 'discard'])->middleware(SerializeRoom::class);

            Route::post('/rooms/{id}/report-disconnect', [LiveRoomController::class, 'reportDisconnect']);

            Route::post('/rooms/{id}/luck-challenge', [LiveGameController::class, 'resolveLuckChallenge'])->middleware(SerializeRoom::class);
            Route::post('/rooms/{id}/react-multi', [LiveGameController::class, 'reactMulti'])->middleware(SerializeRoom::class);
            Route::post('/rooms/{room}/discard-perks', [LiveGameController::class, 'discardPerks'])->middleware(SerializeRoom::class);

            Route::post('/rooms/{id}/debug', [DebugController::class, 'handle'])
                ->middleware([IsAdmin::class, IsDebugRoom::class, SerializeRoom::class]);

            Route::get('/gallery', [\App\Http\Controllers\GalleryController::class, 'index']);
        });

        // ==========================================================
        // ESCUDO API (Privado): Rutas de perfil y admin
        // ==========================================================
        Route::middleware(['throttle:api'])->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::get('/me/pieces', [AuthController::class, 'pieces']);
            Route::post('/me/purchases', [ShopController::class, 'buy']);
            Route::post('/me/secret-room', [AuthController::class, 'secretRoom']);
            Route::get('/me/games', [GameController::class, 'myGames']);

            Route::post('/logout', [AuthController::class, 'logout']);
            Route::post('/logout-all', [AuthController::class, 'logoutAll']);

            Route::get('/users', [UserController::class, 'index']);
            Route::get('/users/{user}', [UserController::class, 'show']);
            Route::put('/users/{user}', [UserController::class, 'update']);
            Route::put('/users/{user}/look', [UserController::class, 'updateLook']);
            Route::get('/users/{user}/games', [GameController::class, 'userGames']);
            Route::delete('/users/{user}/social/{provider}', [SocialAuthController::class, 'unlinkSocialAccount']);
            Route::delete('/users/{user}', [UserController::class, 'destroy']);

            // Denunciar a otro jugador
            Route::post('/reports', [ReportController::class, 'store'])->middleware('throttle:10,1');

            // Solicitudes de amistad
            Route::prefix('friends')->group(function () {
                Route::get('/',        [FriendshipController::class, 'index']);
                Route::get('/pending', [FriendshipController::class, 'pendingReceived']);
                Route::get('/sent',    [FriendshipController::class, 'pendingSent']);

                Route::post('/{user}/request', [FriendshipController::class, 'sendRequest']);
                Route::post('/{user}/accept',  [FriendshipController::class, 'accept']);
                Route::post('/{user}/reject',  [FriendshipController::class, 'reject']);
                Route::post('/{user}/cancel', [FriendshipController::class, 'cancel']);

                Route::delete('/{user}', [FriendshipController::class, 'remove']);
            });


            Route::get('/games', [GameController::class, 'index']);
            Route::get('/games/{game}', [GameController::class, 'show']);

            // Rutas de Administrador
            Route::middleware(IsAdmin::class)->group(function () {
                Route::get('/analytics', [AnalyticsController::class, 'dashboard']);
                Route::post('/users', [UserController::class, 'store']);
                Route::post('/games', [GameController::class, 'store']);
                Route::post('/users/{user}/temp-password', [UserController::class, 'generateTempPassword']);
                Route::delete('/rooms/{id}', [RoomController::class, 'destroy']);

                // ── Sala de control ──
                Route::prefix('admin')->group(function () {
                    Route::get('/overview', [DashboardController::class, 'overview']);
                    Route::get('/live-rooms', [DashboardController::class, 'liveRooms']);
                    Route::post('/live-rooms/{id}/close', [DashboardController::class, 'closeRoom']);
                    Route::get('/system', [DashboardController::class, 'system']);
                    Route::post('/system/clear-cache', [DashboardController::class, 'clearCache']);
                    Route::get('/content', [DashboardController::class, 'content']);

                    Route::get('/moderation', [ModerationController::class, 'queue']);
                    Route::get('/users/{user}/dossier', [ModerationController::class, 'dossier']);
                    Route::post('/users/{user}/approve', [ModerationController::class, 'approve']);
                    Route::post('/users/{user}/rename', [ModerationController::class, 'rename']);
                    Route::post('/users/{user}/suspend', [ModerationController::class, 'suspend']);
                    Route::post('/users/{user}/unsuspend', [ModerationController::class, 'unsuspend']);

                    Route::get('/reports', [AdminReportController::class, 'index']);
                    Route::post('/reports/{report}/resolve', [AdminReportController::class, 'resolve']);

                    Route::get('/announcements', [AnnouncementController::class, 'index']);
                    Route::post('/announcements', [AnnouncementController::class, 'store']);
                    Route::post('/announcements/{announcement}/withdraw', [AnnouncementController::class, 'withdraw']);
                    Route::post('/maintenance', [AnnouncementController::class, 'maintenance']);

                    Route::get('/actions', [AuditController::class, 'index']);

                    Route::get('/export/users', [ExportController::class, 'users']);
                    Route::get('/export/games', [ExportController::class, 'games']);
                });
            });
        });
    });
});
