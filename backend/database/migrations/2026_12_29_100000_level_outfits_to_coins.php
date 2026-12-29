<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Los trajes que se ganaban por nivel pasan a costar monedas: quien llevaba uno vuelve al básico */
return new class extends Migration
{
    public function up(): void
    {
        foreach (['polo', 'remangada', 'rombos', 'acolchado', 'cuelloalto', 'diplomatico', 'esmoquin', 'pieles', 'batin'] as $outfit) {
            DB::table('users')->where('look->outfit', $outfit)->update(['look->outfit' => 'traje']);
        }
    }

    public function down(): void
    {
        // No se guarda quién llevaba cada uno
    }
};
