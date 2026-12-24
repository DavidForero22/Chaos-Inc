<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** El pelo de chad deja de existir: quien lo llevaba pasa al corto y conserva la cabeza */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('users')->where('look->hair', 'chad')->update(['look->hair' => 'corto']);
    }

    public function down(): void
    {
        // No se guarda quién lo llevaba
    }
};
