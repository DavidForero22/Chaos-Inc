<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Campos para la administración: suspensiones, última conexión
 * y revisión de nombres y fotos de perfil.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Suspensión: activa si suspended_at tiene valor y suspended_until
            // es nulo (para siempre) o una fecha futura
            $table->timestamp('suspended_at')->nullable()->after('total_xp');
            $table->timestamp('suspended_until')->nullable()->after('suspended_at');
            $table->string('suspension_reason', 255)->nullable()->after('suspended_until');

            $table->timestamp('last_seen_at')->nullable()->after('suspension_reason');

            // Moderación de nombres y fotos
            $table->timestamp('avatar_changed_at')->nullable()->after('last_seen_at');
            $table->timestamp('avatar_reviewed_at')->nullable()->after('avatar_changed_at');
            $table->timestamp('name_reviewed_at')->nullable()->after('avatar_reviewed_at');

            $table->index('suspended_at');
            $table->index('last_seen_at');
            $table->index('avatar_changed_at');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['suspended_at']);
            $table->dropIndex(['last_seen_at']);
            $table->dropIndex(['avatar_changed_at']);
            $table->dropColumn([
                'suspended_at',
                'suspended_until',
                'suspension_reason',
                'last_seen_at',
                'avatar_changed_at',
                'avatar_reviewed_at',
                'name_reviewed_at',
            ]);
        });
    }
};
