<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * El gorro de fiesta pasa a desbloquearse con el logro del cumpleaños de Chaos Resources,
 * que nadie ha podido conseguir todavía: quien lo llevaba se queda sin gorro.
 * La corona pasa a pedir una victoria: la pierde quien no haya ganado ninguna partida.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('users')->where('look->hat', 'fiesta')->update(['look->hat' => 'nada']);

        $winners = DB::table('game_user')->where('is_guest', false)->where('has_won', true)->whereNotNull('user_id')->select('user_id');
        DB::table('users')
            ->where('look->hat', 'corona')
            ->where(fn($query) => $query->where('is_guest', true)->orWhereNotIn('id', $winners))
            ->update(['look->hat' => 'nada']);
    }

    public function down(): void
    {
        // No se guarda quién los llevaba
    }
};
