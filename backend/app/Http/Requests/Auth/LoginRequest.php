<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'email' => 'required|string|max:255',
            'password' => 'required|string|min:8|max:128',
            'remember' => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'email.required' => __('forms.correo_electronico_obligatorio'),
            'email.string' => __('forms.correo_electronico_no_tiene'),

            'password.required' => __('forms.contrasena_obligatoria'),
            'password.string' => __('forms.contrasena_no_tiene_formato'),
            'password.min' => __('forms.contrasena_debe_tener_menos'),
            'password.max' => __('forms.contrasena_no_puede_superar'),
        ];
    }
}
