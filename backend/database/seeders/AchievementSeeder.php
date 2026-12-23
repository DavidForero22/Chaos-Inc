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
        $achievements = [
            ['id' => 'ach_win_intern'],
            ['id' => 'ach_win_secretary'],
            ['id' => 'ach_win_boss'],
            ['id' => 'ach_win_unionist'],
            ['id' => 'ach_last_unionist'],
            ['id' => 'ach_inherited_boss'],
            ['id' => 'ach_no_passives'],
            ['id' => 'ach_triple_kill'],
            ['id' => 'ach_failed_mass_attack'],
            ['id' => 'ach_play_10'],
            ['id' => 'ach_play_25'],
            ['id' => 'ach_luck'],
            ['id' => 'ach_no_defense'],
            ['id' => 'ach_one_hp'],
            ['id' => 'ach_open_bar'],
            ['id' => 'ach_employee_manual'],
            ['id' => 'ach_ghost_hours'],
            ['id' => 'ach_grudge'],
            ['id' => 'ach_bodyguard'],
            ['id' => 'ach_own_stapler'],
            ['id' => 'ach_empty_desk'],
            ['id' => 'ach_dodge_master'],
            ['id' => 'ach_collective_agreement'],
            ['id' => 'ach_bathroom_layoff'],
            ['id' => 'ach_burnout_back'],
            ['id' => 'ach_clean_hands'],
            ['id' => 'ach_boss_instinct'],
            ['id' => 'ach_middle_manager'],
            ['id' => 'ach_group_raid'],
            ['id' => 'ach_advance_booking'],
        ];

        DB::table('achievements')->insertOrIgnore($achievements);
    }
}
