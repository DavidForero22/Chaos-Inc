<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class AchievementSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('achievements')->insertOrIgnore(
            array_map(fn(string $id) => ['id' => $id], config('game.achievements.all'))
        );
    }
}
