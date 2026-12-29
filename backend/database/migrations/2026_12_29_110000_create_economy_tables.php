<?php

use App\Services\Game\Engine\CoinService;
use App\Services\Game\Engine\ExperienceService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Monedas de cada cuenta, lo que ya ha cobrado una sola vez y las piezas que ha comprado */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->unsignedInteger('coins')->default(0);
        });

        Schema::create('coin_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('concept', 64);
            $table->unsignedInteger('coins');
            $table->timestamp('created_at')->nullable();
            $table->unique(['user_id', 'concept']);
        });

        Schema::create('purchased_pieces', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('piece', 64);
            $table->unsignedInteger('price');
            $table->timestamp('created_at')->nullable();
            $table->unique(['user_id', 'piece']);
        });

        // El logro de la tienda: sin su fila no se podría conceder
        DB::table('achievements')->insertOrIgnore(['id' => 'ach_whole_shop']);

        $this->settleThePast();
    }

    /** Lo conseguido antes de que hubiera monedas no se paga: se apunta como cobrado, con cero */
    private function settleThePast(): void
    {
        $save = function (iterable $rows) {
            foreach (collect($rows)->chunk(500) as $chunk) {
                DB::table('coin_payments')->insertOrIgnore($chunk->map(fn($row) => [...$row, 'coins' => 0, 'created_at' => now()])->values()->all());
            }
        };

        DB::table('achievement_user')->select('id', 'user_id', 'achievement_id')
            ->chunkById(500, fn($owned) => $save($owned->map(fn($a) => ['user_id' => $a->user_id, 'concept' => $a->achievement_id])));

        // Toda partida terminada da experiencia: quien tiene alguna ya ha jugado la primera
        DB::table('users')->where('is_guest', false)->where('total_xp', '>', 0)->select('id', 'total_xp')
            ->chunkById(500, fn($users) => $save($users->flatMap(fn($user) => array_map(
                fn(string $concept) => ['user_id' => $user->id, 'concept' => $concept],
                [CoinService::FIRST_MATCH_CONCEPT, ...array_map(CoinService::rankConcept(...), CoinService::ranksAt(ExperienceService::levelFromXp((int) $user->total_xp)))],
            ))));
    }

    public function down(): void
    {
        Schema::dropIfExists('purchased_pieces');
        Schema::dropIfExists('coin_payments');
        Schema::table('users', fn(Blueprint $table) => $table->dropColumn('coins'));
    }
};
