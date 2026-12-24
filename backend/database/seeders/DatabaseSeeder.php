<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->createFirstAdmin();

        $this->call([
            CardSeeder::class,
            AchievementSeeder::class,
        ]);
    }

    /**
     * Esto se ejecuta en cada arranque: la cuenta se crea solo si no hay ningún administrador,
     * para no deshacer los cambios de contraseña, correo o rol. Si se pierde la contraseña:
     * php artisan admin:password correo@ejemplo.com
     */
    private function createFirstAdmin(): void
    {
        $email    = env('SUPER_ADMIN_EMAIL');
        $username = env('SUPER_ADMIN_USERNAME');
        $password = env('SUPER_ADMIN_PASSWORD');

        if (User::where('role', 'admin')->exists()) {
            return;
        }

        if (!$email || !$username || !$password || User::withTrashed()->where('email', $email)->orWhere('username', $username)->exists()) {
            $this->command?->warn('No se ha creado el administrador inicial: faltan datos SUPER_ADMIN_* o ya existe una cuenta con ese correo o nombre.');
            return;
        }

        User::create(['email' => $email, 'username' => $username, 'password' => Hash::make($password), 'role' => 'admin']);
    }
}
