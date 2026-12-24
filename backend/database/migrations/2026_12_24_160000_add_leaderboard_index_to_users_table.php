<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** La clasificación lee los diez primeros de este índice en vez de ordenar todos los usuarios */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->index(['is_guest', 'total_xp']);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['is_guest', 'total_xp']);
        });
    }
};
