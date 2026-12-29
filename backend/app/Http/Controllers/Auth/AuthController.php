<?php
// app/Http/Controllers/Auth/AuthController.php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterUserRequest;
use Illuminate\Http\Request;
use App\Http\Resources\UserResource;
use App\Services\Auth\AuthService;
use App\Services\Game\Engine\AchievementService;
use App\Support\CharacterLook;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    protected $authService;
    protected AchievementService $achievementService;

    public function __construct(AuthService $authService, AchievementService $achievementService)
    {
        $this->authService = $authService;
        $this->achievementService = $achievementService;
    }

    public function me(Request $request)
    {
        return response()->json([
            'user' => new UserResource($request->user()),
            'newAchievements' => $this->achievementService->evaluateLoginAchievements($request->user()),
        ], 200);
    }

    /**
     * Piezas especiales del personaje que ya ha desbloqueado.
     */
    public function pieces(Request $request)
    {
        return response()->json([
            'unlocked' => CharacterLook::unlockedBy($request->user()),
            'coins'    => (int) $request->user()->coins,
        ]);
    }

    /**
     * Ha entrado en la habitación secreta de la web.
     */
    public function secretRoom(Request $request)
    {
        return response()->json(['newAchievements' => $this->achievementService->enterSecretRoom($request->user())]);
    }

    public function register(RegisterUserRequest $request)
    {
        $user = $this->authService->register($request->validated());

        return response()->json([
            'user' => new UserResource($user),
            'message' => __('auth.usuario_registrado_correctamente_favor')
        ], 201);
    }

    public function login(LoginRequest $request)
    {
        $user = $this->authService->login($request->validated());

        $request->session()->regenerate();

        return response()->json([
            'user' => new UserResource($user),
            'newAchievements' => $this->achievementService->evaluateLoginAchievements($user),
            'message' => __('auth.inicio_sesion_correcto')
        ], 200);
    }

    public function guestLogin(Request $request)
    {
        $request->validate([
            'username' => 'required|string|min:2|max:15'
        ]);

        $user = $this->authService->guestLogin($request->username);

        // EXCEPCIÓN OBLIGATORIA: Logueamos al invitado porque no sabe su contraseña generada
        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return response()->json([
            'user' => new UserResource($user),
            'message' => __('auth.invitado_conectado')
        ], 201);
    }

    public function logout(Request $request)
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => __('auth.sesion_cerrada_correctamente')], 200);
    }

    public function logoutAll(Request $request)
    {
        $user = $request->user();

        // Quien entra con Google o Discord puede no tener contraseña
        if ($user->password !== null) {
            $request->validate(
                ['password' => 'required|string|max:128'],
                ['password.*' => __('auth.escribe_contrasena')]
            );

            if (!Hash::check($request->input('password'), $user->password)) {
                throw ValidationException::withMessages(['password' => __('auth.contrasena_no_correcta')]);
            }
        }

        $user->closeSessions();
        Auth::guard('web')->logoutCurrentDevice();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => __('auth.han_cerrado_todas_tus')], 200);
    }
}
