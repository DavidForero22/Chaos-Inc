<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Las partidas con bots se guardan, pero marcadas: no cuentan en las estadísticas del panel.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('games', function (Blueprint $table) {
            $table->unsignedTinyInteger('bots')->default(0);
        });
        Schema::table('game_user', function (Blueprint $table) {
            $table->boolean('is_bot')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('games', function (Blueprint $table) {
            $table->dropColumn('bots');
        });
        Schema::table('game_user', function (Blueprint $table) {
            $table->dropColumn('is_bot');
        });
    }
};
