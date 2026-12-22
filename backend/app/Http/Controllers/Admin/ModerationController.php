<?php
// app/Http/Controllers/Admin/ModerationController.php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Admin\AuditService;
use App\Services\Admin\ModerationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Revisión de nombres y fotos, suspensiones y expediente.
 */
class ModerationController extends Controller
{
    public function __construct(
        protected ModerationService $moderation,
        protected AuditService $audit,
    ) {}

    public function queue(): JsonResponse
    {
        return response()->json($this->moderation->getQueue());
    }

    public function dossier(User $user): JsonResponse
    {
        return response()->json($this->moderation->getDossier($user));
    }

    public function approve(Request $request, User $user): JsonResponse
    {
        $kind = $request->validate(['kind' => 'required|in:name,avatar'])['kind'];

        $kind === 'name'
            ? $this->moderation->approveName($user)
            : $this->moderation->approveAvatar($user);

        $this->audit->log($request->user(), "moderation.approve_{$kind}", 'user', $user->id, $user->username);

        return response()->json(['message' => $kind === 'name' ? 'Nombre aprobado.' : 'Foto aprobada.']);
    }

    public function rename(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'username' => ['nullable', 'string', 'min:3', 'max:20', 'regex:/^[a-zA-Z0-9_\-áéíóúÁÉÍÓÚñÑ]+$/u'],
        ]);

        $old = $user->username;
        $new = $this->moderation->rename($user, $data['username'] ?? null);

        $this->audit->log($request->user(), 'user.rename', 'user', $user->id, $new, ['from' => $old, 'to' => $new]);

        return response()->json(['message' => "Nombre cambiado a {$new}.", 'username' => $new]);
    }

    public function removeAvatar(Request $request, User $user): JsonResponse
    {
        $this->moderation->removeAvatar($user);
        $this->audit->log($request->user(), 'user.remove_avatar', 'user', $user->id, $user->username);

        return response()->json(['message' => 'Foto de perfil quitada.']);
    }

    public function suspend(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'days'   => 'nullable|integer|in:1,3,7,30',
            'reason' => 'required|string|min:3|max:255',
        ]);

        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'No puedes suspender tu propia cuenta.'], 422);
        }
        if ($user->role === 'admin') {
            return response()->json(['message' => 'No se puede suspender a un administrador.'], 422);
        }

        $days = $data['days'] ?? null;
        $this->moderation->suspend($user, $days, $data['reason']);

        $this->audit->log($request->user(), 'user.suspend', 'user', $user->id, $user->username, [
            'days'   => $days,
            'reason' => $data['reason'],
        ]);

        return response()->json(['message' => "{$user->username} queda suspendido."]);
    }

    public function unsuspend(Request $request, User $user): JsonResponse
    {
        $this->moderation->unsuspend($user);
        $this->audit->log($request->user(), 'user.unsuspend', 'user', $user->id, $user->username);

        return response()->json(['message' => "Se ha levantado la suspensión de {$user->username}."]);
    }
}
