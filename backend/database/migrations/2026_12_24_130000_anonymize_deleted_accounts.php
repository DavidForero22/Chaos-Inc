<?php

use App\Services\Auth\AccountAnonymizer;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Las cuentas borradas antes de este cambio seguían con su nombre en partidas, denuncias y registro */
return new class extends Migration
{
    public function up(): void
    {
        $anonymizer = app(AccountAnonymizer::class);

        DB::table('users')->whereNotNull('deleted_at')->select(['id', 'username'])->orderBy('id')
            ->chunkById(200, function ($users) use ($anonymizer) {
                foreach ($users as $user) {
                    $anonymizer->clearTraces($user->id, $user->username);
                }
            });

        DB::table('users')->whereNotNull('deleted_at')
            ->update(['remember_token' => null, 'look' => null, 'avatar' => null, 'suspension_reason' => null, 'last_seen_at' => null]);

        // En las partidas canceladas los invitados no guardan su id: los de hace más de un día ya han caducado
        DB::table('game_user')->whereNull('user_id')->where('is_guest', true)->where('created_at', '<', now()->subDay())
            ->update(['display_name' => 'DeletedGuest']);
    }

    public function down(): void
    {
        // Los nombres antiguos no se pueden recuperar
    }
};
