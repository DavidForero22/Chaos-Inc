<?php

namespace App\Http\Requests\Room;

use Illuminate\Foundation\Http\FormRequest;

class JoinRoomRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'password' => 'sometimes|string|nullable|min:8|max:128',
        ];
    }

    public function messages(): array
    {
        return [
            'password.string' => __('forms.contrasena_no_tiene_formato'),
            'password.min' => __('forms.contrasena_debe_tener_menos'),
            'password.max' => __('forms.contrasena_no_puede_superar'),
        ];
    }
}
