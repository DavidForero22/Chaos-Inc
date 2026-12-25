<?php

namespace App\Http\Requests\Game;

use Illuminate\Foundation\Http\FormRequest;

class PlayActionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Identificador de instancia de carta (string único generado en el servidor)
            'card_id' => 'required|string',
            'target_id' => 'required|string',
            'sacrifice_card_id' => 'nullable|string',
            'perk_key' => 'nullable|string|in:has_shield,vision_bonus,has_distance,has_storage,has_luck,has_potato_launcher',
        ];
    }

    /**
     * Mensajes de error personalizados para la validación.
     */
    public function messages(): array
    {
        return [
            'card_id.required'     => __('forms.necesario_identificar_carta_realizar'),
            'card_id.string'       => __('forms.identificador_carta_no_valido'),

            'target_id.required' => __('forms.debes_seleccionar_empleado_objetivo'),
            'target_id.integer'   => __('forms.id_objetivo_debe_ser'),

            'perk_key.string'      => __('forms.identificador_perk_no_valido'),
            'perk_key.in'          => __('forms.perk_seleccionada_no_existe'),
        ];
    }
}
