<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Estrés que un Secretario ha quitado a Jefes en cada partida (logro acumulativo).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('game_user', function (Blueprint $table) {
            $table->unsignedInteger('boss_healing_done')->default(0)->after('healing_done');
        });
    }

    public function down(): void
    {
        Schema::table('game_user', function (Blueprint $table) {
            $table->dropColumn('boss_healing_done');
        });
    }
};
