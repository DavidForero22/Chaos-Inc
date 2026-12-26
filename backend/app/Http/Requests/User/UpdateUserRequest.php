<?php
// app/Http/Requests/User/UpdateUserRequest.php

namespace App\Http\Requests\User;

use App\Models\User;
use App\Rules\VisibleName;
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
            'username' => ['nullable', 'string', 'unique:users,username,' . $userId],
        ];

        // Un nombre antiguo que no cumpla las reglas no impide cambiar otros datos
        if ($this->input('username') !== $targetUser->username) {
            array_push($rules['username'], 'min:3', 'max:30', new VisibleName());
        }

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
            'username.string' => __('forms.nombre_usuario_no_tiene'),
            'username.min' => __('forms.nombre_usuario_debe_tener'),
            'username.max' => __('forms.nombre_usuario_no_puede'),
            'username.unique' => __('forms.este_nombre_usuario_ya_esta'),
            'email.email'     => __('forms.favor_proporciona_direccion_correo'),
            'email.unique'    => __('forms.este_correo_electronico_ya_esta'),
            'current_password.*' => __('forms.escribe_contrasena_actual_correctamente'),
            'password.max'    => __('forms.contrasena_no_puede_superar'),
            'password.min'    => __('forms.contrasena_debe_tener_menos'),
            'role.in'         => __('forms.rol_seleccionado_no_valido'),
            'activeAchievements.array' => __('forms.formato_logros_no_valido'),
        ];
    }
}
