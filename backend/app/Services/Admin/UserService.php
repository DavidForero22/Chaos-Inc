<?php
// App/Services/Admin/UserService.php

namespace App\Services\Admin;

use App\Events\RoomStateUpdated;
use App\Exceptions\UserException;
use App\Models\User;
use App\Support\CharacterLook;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;

class UserService
{
    public function getAllUsers($perPage = 20, array $filters = [])
    {
        $query = User::query();

        // Filtro: Búsqueda por nombre
        if (!empty($filters['search'])) {
            $term = '%' . addcslashes($filters['search'], '%_\\') . '%';
            $query->where(fn($q) => $q->where('username', 'LIKE', $term)->orWhere('email', 'LIKE', $term));
        }

        // Filtro: Rol
        if (!empty($filters['role']) && $filters['role'] !== 'all') {
            if ($filters['role'] === 'guest') {
                $query->where('is_guest', true);
            } else {
                $query->where('role', $filters['role'])
                    ->where('is_guest', false);
            }
        }

        // Filtro: Estado (suspendidos)
        if (($filters['status'] ?? 'all') === 'suspended') {
            $query->whereNotNull('suspended_at')
                ->where(fn($q) => $q->whereNull('suspended_until')->orWhere('suspended_until', '>', now()));
        }

        // Ordenación
        $sortField = $filters['sortField'] ?? 'username';
        $sortDir = (!empty($filters['sortDir']) && $filters['sortDir'] === 'desc') ? 'desc' : 'asc';

        // Mapeamos el campo del frontend ('joinedAt') a la columna real de la BD ('created_at')
        $dbField = match ($sortField) {
            'joinedAt'   => 'created_at',
            'lastSeenAt' => 'last_seen_at',
            'totalXp'    => 'total_xp',
            default      => 'username',
        };

        $query->orderBy($dbField, $sortDir);

        return $query->paginate($perPage);
    }

    public function getUserById($id)
    {
        return User::findOrFail($id);
    }

    public function createUser(array $data)
    {

        $data['role'] = $data['role'] ?? 'user';

        return User::create($data);
    }

    public function updateUser($id, array $data)
    {
        Log::info("Datos recibidos para actualizar el usuario", $data);
        $user = User::findOrFail($id);

        // EXTRAER CAMPOS DE ACCIÓN
        $unlinkGoogle       = Arr::pull($data, 'unlinkGoogle', false);
        $unlinkDiscord      = Arr::pull($data, 'unlinkDiscord', false);
        $resetXp            = Arr::pull($data, 'resetXp', false);
        $activeAchievements = Arr::pull($data, 'activeAchievements');

        // SINCRONIZAR LOGROS CON FECHA (PIVOT)
        if (is_array($activeAchievements)) {
            $syncData = [];
            // Cargar los logros actuales para no sobrescribir su fecha original
            $currentAchievements = $user->achievements->keyBy('id');

            foreach ($activeAchievements as $achId) {
                if ($currentAchievements->has($achId)) {
                    // Si ya lo tenía, conservar su fecha
                    $syncData[$achId] = ['unlocked_at' => $currentAchievements->get($achId)->pivot->unlocked_at];
                } else {
                    // Si es un logro nuevo asignado por el admin, poner la fecha de hoy
                    $syncData[$achId] = ['unlocked_at' => now()];
                }
            }

            $user->achievements()->sync($syncData);

            // Al retirar un logro, su pieza deja de estar disponible
            $missing = CharacterLook::missing($user->look, $user);
            if ($missing) {
                $basic = array_map(fn($options) => $options[0], array_intersect_key(CharacterLook::PIECES, $missing));
                $data['look'] = [...$user->look, ...$basic];
            }
        }

        // PROCESAR ACCIONES DE SEGURIDAD Y PROGRESO
        if ($unlinkGoogle) {
            $user->socialAccounts()->where('provider_name', 'google')->delete();
        }

        if ($unlinkDiscord) {
            $user->socialAccounts()->where('provider_name', 'discord')->delete();
        }

        if ($resetXp) {
            $data['total_xp'] = 0;
        }

        // ACTUALIZAR EL RESTO DE DATOS
        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        }

        $user->update($data);

        return $user;
    }

    public function generateTempPassword($id)
    {
        $user = User::findOrFail($id);

        $rawPassword = Str::random(10);

        $user->update([
            'password' => Hash::make($rawPassword)
        ]);

        return $rawPassword;
    }

    /**
     * Guarda el personaje. En la partida se juega con el que tenías al empezar, así que
     * mientras dura no se puede cambiar.
     */
    public function updateLook(User $user, array $look): User
    {
        $roomId = Redis::get("player:{$user->id}:room");
        $status = $roomId ? Redis::hget("room:{$roomId}:state", 'status') : null;

        if ($status === 'in_game') {
            throw new UserException(UserException::LOOK_LOCKED, 'No puedes cambiar de personaje durante la partida.', 409);
        }

        // Lo que ya llevaba se queda: un logro nuevo no le quita la cabeza a quien tenía el platino
        if (CharacterLook::missing(array_diff_assoc($look, $user->look), $user)) {
            throw new UserException(UserException::PIECE_LOCKED, 'Tu personaje lleva alguna pieza que todavía no has desbloqueado.', 403);
        }

        $user->update(['look' => $look]);

        // Los demás ven el cambio en la sala de espera
        if ($status === 'waiting') {
            event(new RoomStateUpdated($roomId));
        }

        return $user;
    }

    public function deleteUser($id)
    {
        // Usar transacciones evita inconsistencias si algo falla a la mitad
        return DB::transaction(function () use ($id) {
            $user = User::findOrFail($id);

            // Limpiar datos personales 
            $user->update([
                'username' => 'DeletedPlayer_' . $user->id,
                'email'    => 'deleted_' . $user->id . '@example.com',
                'password' => 'anonimized',
                'look'     => null,
            ]);
            $user->forceFill(['avatar' => null])->save();

            // Eliminar todas las vinculaciones sociales 
            $user->socialAccounts()->delete();
            $user->delete();

            return $user;
        });
    }

    /**
     * Obtiene el top 10 de usuarios registrados con más experiencia.
     */
    public function getTopTenUsers()
    {
        return User::select(['id', 'username', 'look', 'total_xp'])
            ->where('is_guest', false)
            ->orderBy('total_xp', 'desc')
            ->take(10)
            ->get();
    }
}
