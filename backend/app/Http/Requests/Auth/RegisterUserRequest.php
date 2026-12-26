<?php
// backend\app\Http\Requests\Auth\RegisterUserRequest.php

namespace App\Http\Requests\Auth;

use App\Rules\VisibleName;
use Illuminate\Foundation\Http\FormRequest;

class RegisterUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'username' => ['required', 'string', 'min:3', 'max:30', new VisibleName(), 'unique:users,username'],
            'email' => 'required|string|email|min:5|max:255|unique:users,email',
            'password' => 'required|string|min:8|max:128|confirmed',
        ];
    }

    public function messages(): array
    {
        return [
            'username.required' => __('forms.nombre_usuario_obligatorio'),
            'username.string' => __('forms.nombre_usuario_no_tiene'),
            'username.min' => __('forms.nombre_usuario_debe_tener'),
            'username.max' => __('forms.nombre_usuario_no_puede'),
            'username.unique' => __('forms.nombre_usuario_ya_esta'),

            'email.required' => __('forms.correo_electronico_obligatorio'),
            'email.string' => __('forms.correo_electronico_no_tiene'),
            'email.email' => __('forms.correo_electronico_no_tiene'),
            'email.min' => __('forms.correo_electronico_debe_tener'),
            'email.max' => __('forms.correo_electronico_no_puede'),
            'email.unique' => __('forms.correo_electronico_ya_esta'),

            'password.required' => __('forms.contrasena_obligatoria'),
            'password.string' => __('forms.contrasena_no_tiene_formato'),
            'password.min' => __('forms.contrasena_debe_tener_menos'),
            'password.max' => __('forms.contrasena_no_puede_superar'),
            'password.confirmed' => __('forms.contrasenas_no_coinciden'),
        ];
    }
}
