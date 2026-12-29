<?php
// app/Services/Auth/AccountAnonymizer.php

namespace App\Services\Auth;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Archiva una cuenta sin dejar rastro de quién era. Las partidas, las denuncias y el registro de
 * administración se conservan, con un nombre anónimo en lugar del suyo.
 */
class AccountAnonymizer
{
    public function archive(User $user): void
    {
        DB::transaction(function () use ($user) {
            $oldName = $user->username;
            $name = ($user->is_guest ? 'DeletedGuest_' : 'DeletedPlayer_') . $user->id;

            $user->socialAccounts()->delete();
            $user->forceFill([
                'username'          => $name,
                'email'             => strtolower($name) . '@example.com',
                'password'          => Hash::make(Str::random(32)),
                'remember_token'    => null,
                'look'              => null,
                'avatar'            => null,
                'suspension_reason' => null,
                'last_seen_at'      => null,
                'coins'             => 0,
            ])->save();

            $this->clearTraces($user->id, $name, $oldName);
            DB::table('coin_payments')->where('user_id', $user->id)->delete();
            DB::table('purchased_pieces')->where('user_id', $user->id)->delete();
            $user->delete();
        });
    }

    /**
     * Cambia el nombre guardado en otras tablas y borra lo que solo servía a esa cuenta.
     * Con el nombre antiguo se encuentran también las filas que no guardan el id (invitados).
     */
    public function clearTraces(int $id, string $name, ?string $oldName = null): void
    {
        $this->rename('game_user', 'user_id', 'display_name', $id, $name, $oldName);
        $this->rename('player_reports', 'reporter_id', 'reporter_name', $id, $name);
        $this->rename('player_reports', 'reported_user_id', 'reported_name', $id, $name, $oldName);
        $this->rename('admin_actions', 'admin_id', 'admin_name', $id, $name);

        $actions = DB::table('admin_actions')->where('target_type', 'user')->where('target_id', (string) $id);
        (clone $actions)->update(['target_label' => $name]);

        // Los cambios de nombre guardan el anterior y el nuevo
        foreach ((clone $actions)->whereNotNull('details')->get(['id', 'details']) as $action) {
            $details = json_decode($action->details, true) ?: [];
            $clean = array_diff_key($details, ['from' => 1, 'to' => 1]);
            if ($clean !== $details) {
                DB::table('admin_actions')->where('id', $action->id)->update(['details' => $clean ? json_encode($clean) : null]);
            }
        }

        DB::table('friendships')->where('sender_id', $id)->orWhere('receiver_id', $id)->delete();
        DB::table('achievement_user')->where('user_id', $id)->delete();
        DB::table('user_discovered_cards')->where('user_id', $id)->delete();
    }

    private function rename(string $table, string $idColumn, string $nameColumn, int $id, string $name, ?string $oldName = null): void
    {
        DB::table($table)->where($idColumn, $id)->update([$nameColumn => $name]);

        if ($oldName !== null) {
            DB::table($table)->whereNull($idColumn)->where($nameColumn, $oldName)->update([$nameColumn => $name]);
        }
    }
}
