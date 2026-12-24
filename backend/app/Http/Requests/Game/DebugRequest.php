<?php

namespace App\Http\Requests\Game;

use Illuminate\Foundation\Http\FormRequest;

class DebugRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Cambios en los jugadores: se aplican todos juntos y en orden
            'changes'                 => ['required_without:room_actions', 'array', 'min:1', 'max:60'],
            'changes.*.player_id'     => ['required', 'integer'],
            'changes.*.set_stress'    => ['sometimes', 'integer', 'min:0', 'max:5'],
            'changes.*.set_is_dead'   => ['sometimes', 'boolean'],
            'changes.*.add_cards'     => ['sometimes', 'array', 'max:20'],
            'changes.*.add_cards.*'   => ['integer', 'min:1'],
            'changes.*.remove_cards'  => ['sometimes', 'array', 'max:60'],
            'changes.*.remove_cards.*' => ['string', 'uuid'],

            // Acciones de sala
            'room_actions'            => ['sometimes', 'array'],
            'room_actions.force_win'  => ['required_with:room_actions', 'string', 'in:boss,intern,union,cancelled'],
        ];
    }

    public function messages(): array
    {
        return [
            'changes.required_without'         => 'No hay ningún cambio que aplicar.',
            'changes.*.player_id.required'     => 'Falta el jugador de uno de los cambios.',
            'changes.*.set_stress.min'         => 'El estrés no puede ser negativo.',
            'changes.*.set_stress.max'         => 'El estrés no puede pasar del máximo del jugador.',
            'room_actions.force_win.in'        => 'force_win debe ser: boss, intern, union o cancelled.',
        ];
    }
}
