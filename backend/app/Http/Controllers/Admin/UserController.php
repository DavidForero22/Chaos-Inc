<?php
// app/Http/Controllers/Admin/UserController.php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\StoreUserRequest;
use App\Http\Requests\User\UpdateLookRequest;
use App\Http\Requests\User\UpdateUserRequest;
use App\Http\Resources\LeaderBoardResource;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\Admin\AuditService;
use App\Services\Admin\UserService;
use App\Services\Game\Engine\AchievementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class UserController extends Controller
{
    protected $userService;
    protected AuditService $audit;

    public function __construct(UserService $userService, AuditService $audit)
    {
        $this->userService = $userService;
        $this->audit = $audit;
    }

    public function index(Request $request)
    {
        $filters = $this->textFilters($request, ['search', 'role', 'status', 'sortField', 'sortDir']);

        $users = $this->userService->getAllUsers(20, $filters, $request->user()->role === 'admin');

        return UserResource::collection($users);
    }

    public function store(StoreUserRequest $request)
    {
        $user = $this->userService->createUser($request->validated());
        $this->audit->log($request->user(), 'user.create', 'user', $user->id, $user->username, ['role' => $user->role]);

        return new UserResource($user);
    }

    public function show(Request $request, $id)
    {
        $user = $this->userService->getUserById($id);

        // Relaciones públicas (Partidas y Logros)
        $relationsToLoad = [
            'games.participants',
            'games.cardUsages',
            'achievements',
            'friendsOfMine',
            'friendOf',
        ];

        // Permitir ver cuentas sociales si es el propio usuario o si es un administrador
        if ($request->user() && ($request->user()->id == $id || $request->user()->role === 'admin')) {
            $relationsToLoad[] = 'socialAccounts';
        }

        $user->load($relationsToLoad);

        return new UserResource($user);
    }

    public function update(UpdateUserRequest $request, $id)
    {
        $authUser = $request->user();
        $targetUser = $this->userService->getUserById($id);

        // Solo admin o el propio usuario pueden editar
        if ($authUser->role !== 'admin' && $authUser->id !== $targetUser->id) {
            return response()->json(['message' => 'No tienes permiso para editar este perfil.'], 403);
        }

        // Estos campos solo sirven para administrar cuentas ajenas, nunca la propia
        if ($authUser->id === $targetUser->id && $request->hasAny(['role', 'unlinkGoogle', 'unlinkDiscord', 'resetXp', 'activeAchievements'])) {
            return response()->json(['message' => 'No puedes administrar tu propia cuenta. Cambia tus datos desde tu perfil.'], 403);
        }

        $validated = Arr::except($request->validated(), 'current_password');

        // Eliminar del array cualquier campo que esté vacío o sea nulo
        $dataToUpdate = array_filter($validated, function ($value) {
            return $value !== null && $value !== '';
        });

        // Si después de limpiar los vacíos no queda nada por actualizar, devolver éxito sin hacer nada
        if (empty($dataToUpdate)) {
            return response()->json([
                'message' => 'No se detectaron cambios.',
                'user' => new UserResource($targetUser->load('socialAccounts'))
            ], 200);
        }

        $before = $targetUser->username;
        $user = $this->userService->updateUser($id, $dataToUpdate);
        $user->load('socialAccounts');

        // Contraseña nueva: se cierran las demás sesiones y sigue abierta la de quien la cambia
        if (isset($dataToUpdate['password'])) {
            $user->closeSessions();

            if ($authUser->id === $user->id && $request->hasSession()) {
                Auth::guard('web')->login($user, $request->hasCookie(Auth::guard('web')->getRecallerName()));
                $request->session()->regenerate();
            }
        }

        // Solo se apunta cuando un administrador edita a otra persona
        if ($authUser->role === 'admin' && $authUser->id !== $targetUser->id) {
            $this->audit->log($authUser, 'user.update', 'user', $user->id, $user->username, [
                'fields' => array_values(array_diff(array_keys($dataToUpdate), ['password_confirmation', 'current_password'])),
                'from'   => $before !== $user->username ? $before : null,
            ]);
        }

        return response()->json([
            'message' => 'Perfil actualizado con éxito.',
            'user' => new UserResource($user)
        ], 200);
    }

    public function generateTempPassword(Request $request, $id)
    {
        $authUser = $request->user();

        if ($authUser->role !== 'admin') {
            return response()->json(['message' => 'Acceso denegado. Solo administradores.'], 403);
        }

        if ((int) $id === $authUser->id) {
            return response()->json(['message' => 'No puedes generar una contraseña temporal para tu propia cuenta.'], 403);
        }

        $rawPassword = $this->userService->generateTempPassword($id);
        $target = $this->userService->getUserById($id);
        $this->audit->log($authUser, 'user.temp_password', 'user', $target->id, $target->username);

        return response()->json([
            'message' => 'Contraseña temporal generada con éxito.',
            'temp_password' => $rawPassword, 
        ], 200);
    }

    public function updateLook(UpdateLookRequest $request, User $user, AchievementService $achievementService): JsonResponse
    {
        Gate::authorize('update', $user);
        $this->userService->updateLook($user, $request->validated('look'));

        return response()->json([
            'message'         => 'Personaje guardado.',
            'look'            => $user->look,
            'newAchievements' => $request->user()->is($user) ? $achievementService->evaluateProgressAchievements($user) : [],
        ]);
    }

    public function destroy($id)
    {
        $targetUser = $this->userService->getUserById($id);

        Gate::authorize('delete', $targetUser);

        $deleted = $this->userService->deleteUser($id);

        if (request()->user()->id !== $targetUser->id) {
            $this->audit->log(request()->user(), 'user.delete', 'user', $id, $deleted->username);
        }
        return response()->noContent();
    }

    /**
     * Devuelve la clasificación global (Top 10).
     */
    public function leaderboard(): JsonResponse
    {
        $topUsers = $this->userService->getTopTenUsers();

        return response()->json(
            LeaderBoardResource::collection($topUsers)
        );
    }
}
