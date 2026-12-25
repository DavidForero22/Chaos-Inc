<?php
// app/Http/Requests/Game/ReactionRequest.php

namespace App\Http\Requests\Game;

use Illuminate\Foundation\Http\FormRequest;

class ReactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'reaction' => 'required|string|in:dodge,accept',
            'card_id'  => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return ['reaction.*' => __('forms.reaccion_no_valida'), 'card_id.*' => __('forms.identificador_carta_no_valido')];
    }
}
