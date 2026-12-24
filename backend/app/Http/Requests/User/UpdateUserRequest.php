<?php
// app/Http/Requests/User/UpdateUserRequest.php

namespace App\Http\Requests\User;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // La autorización real la haremos en el controlador
    }

    public function rules(): array
    {
        $userId = $this->route('user');
        $targetUser = User::findOrFail($userId);
        $authUser = $this->user();

        $isAdmin = $authUser && $authUser->role === 'admin';

        // Regla base: El nombre de usuario siempre se puede intentar actualizar
        $rules = [
            'username' => 'nullable|string|max:255|unique:users,username,' . $userId,
        ];

        // Si es administrador, puede editar todo y enviar campos de gestión
        if ($isAdmin) {
            $rules['email']    = 'nullable|string|email|max:255|unique:users,email,' . $userId;
            $rules['password'] = 'nullable|string|min:8';
            $rules['role']     = 'nullable|in:admin,user,guest';

            // Campos de administraciñin
            $rules['unlinkGoogle']  = 'nullable|boolean';
            $rules['unlinkDiscord'] = 'nullable|boolean';
            $rules['resetXp']       = 'nullable|boolean';

            // Validar que sea un array y que sus elementos sean strings
            $rules['activeAchievements']   = 'nullable|array';
            $rules['activeAchievements.*'] = 'string';
        } else {
            // El correo solo lo pueden editar usuarios registrados que no usen OAuth
            if (!$targetUser->isOAuthUser() && !$targetUser->is_guest) {
                $rules['email'] = 'nullable|string|email|max:255|unique:users,email,' . $userId;
            }
        }

        // Cambiar el correo o la contraseña propios exige la actual: una sesión robada no basta
        if ($authUser && $authUser->id === $targetUser->id && !$targetUser->is_guest) {
            $rules['password'] = 'nullable|string|min:8|max:128';

            $email = $this->input('email');
            $changesEmail = isset($rules['email']) && is_string($email) && $email !== '' && $email !== $targetUser->email;

            if ($targetUser->password !== null && ($changesEmail || $this->filled('password'))) {
                $rules['current_password'] = 'required|string|max:128|current_password:web';
            }
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'username.unique' => 'Este nombre de usuario ya está en uso por otro jugador.',
            'email.email'     => 'Por favor, proporciona una dirección de correo electrónico válida.',
            'email.unique'    => 'Este correo electrónico ya está vinculado a otra cuenta.',
            'current_password.*' => 'Escribe tu contraseña actual correctamente para cambiar el correo o la contraseña.',
            'password.max'    => 'La contraseña no puede superar 128 caracteres.',
            'password.min'    => 'La contraseña debe tener al menos 8 caracteres.',
            'role.in'         => 'El rol seleccionado no es válido.',
            'activeAchievements.array' => 'El formato de los logros no es válido.',
        ];
    }
}
