<?php
// routes/console.php

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Services\Auth\AccountAnonymizer;

/**
 * Purgar invitados expirados (Con Anonimización y Soft Delete)
 * @return int Número de usuarios borrados
 */
$purgeGuestsTask = function () {
    // Definir el límite (invitados con más de 24 horas)
    $expiredGuests = User::where('is_guest', true)
        ->where('created_at', '<', now()->subDay())
        ->get();

    $count = $expiredGuests->count();

    foreach ($expiredGuests as $guest) {

        // Limpiar cualquier sesión activa en la base de datos 
        DB::table('sessions')->where('user_id', $guest->id)->delete();

        // Anonimizar los datos (también en sus partidas) y archivar la cuenta
        app(AccountAnonymizer::class)->archive($guest);
    }

    return $count;
};

// COMANDO MANUAL
Artisan::command('guests:purge', function () use ($purgeGuestsTask) {
    $this->info("Iniciando purga manual de invitados...");

    $count = $purgeGuestsTask();

    if ($count <= 0) {
        $this->info("No había invitados antiguos para eliminar.");
    } else {
        $this->info("Limpieza completada: Se han anonimizado y archivado {$count} invitados antiguos.");
    }
})->purpose('Anonimiza y archiva invitados con más de 24h de antigüedad');


// TAREA PROGRAMADA (Cada hora)
Schedule::call($purgeGuestsTask)
    ->hourly()
    ->name('purge-guests');


// LATIDO DEL PROGRAMADOR (cada minuto): la Sala de control lo usa para saber
// si las tareas programadas siguen funcionando
Schedule::call(function () {
    \Illuminate\Support\Facades\Cache::put(\App\Services\Admin\SystemService::HEARTBEAT_KEY, now()->timestamp, 600);
})->everyMinute()->name('scheduler-heartbeat');
