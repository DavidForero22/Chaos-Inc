<?php

namespace App\Http\Requests\User;

use Illuminate\Foundation\Http\FormRequest;

class StoreUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'username' => 'required|string|max:255|unique:users,username',
            'email' => 'required|string|email|max:255|unique:users,email',
            'password' => 'required|string|min:8', // Puedes añadir '|confirmed' si usas 2 campos de contraseña
            'role' => 'sometimes|in:admin,user',
        ];
    }

    public function messages(): array
    {
        return [
            'username.required' => __('forms.requiere_nombre_usuario'),
            'username.unique' => __('forms.este_nombre_usuario_ya'),
            'email.required' => __('forms.requiere_direccion_correo_electronico'),
            'email.email' => __('forms.favor_proporciona_direccion_correo'),
            'email.unique' => __('forms.este_correo_electronico_ya'),
            'password.required' => __('forms.requiere_contrasena'),
            'password.min' => __('forms.contrasena_debe_tener_menos'),
            'role.in' => __('forms.rol_seleccionado_no_valido'),
        ];
    }
}
