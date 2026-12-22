<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Denuncias de un jugador a otro.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('player_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reporter_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('reporter_name');
            $table->foreignId('reported_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('reported_name');
            $table->foreignId('game_id')->nullable()->constrained('games')->nullOnDelete();
            $table->string('room_id', 16)->nullable();
            $table->enum('reason', ['insults', 'cheating', 'abandon', 'name', 'avatar', 'other']);
            $table->string('comment', 500)->nullable();
            $table->enum('status', ['pending', 'resolved', 'dismissed'])->default('pending')->index();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->string('resolution_note', 500)->nullable();
            $table->timestamps();

            $table->index(['reported_user_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('player_reports');
    }
};
