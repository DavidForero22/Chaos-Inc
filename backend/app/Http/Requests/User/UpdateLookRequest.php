<?php
// app/Http/Requests/User/UpdateLookRequest.php

namespace App\Http\Requests\User;

use App\Support\CharacterLook;
use Illuminate\Foundation\Http\FormRequest;

class UpdateLookRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // La autorización real la hace el controlador
    }

    public function rules(): array
    {
        return CharacterLook::rules();
    }

    public function messages(): array
    {
        return [
            'look.*' => __('forms.personaje_tiene_alguna_pieza'),
            'look.*.*' => __('forms.personaje_tiene_alguna_pieza'),
        ];
    }
}
