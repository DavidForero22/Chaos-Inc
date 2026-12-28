<?php

namespace App\Http\Requests\Room;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Auth\Access\AuthorizationException;

class UpdateRoomRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if (!$user || $user->is_guest) {
            return false;
        }
        return true;
    }

    protected function failedAuthorization()
    {
        throw new AuthorizationException(__('forms.no_tienes_permiso_editar'));
    }

    public function rules(): array
    {
        return [
            'name'         => 'required|string|min:3|max:50',
            'max_players'  => 'required|integer|min:3|max:6',
            'is_private'   => 'required|boolean',
            'keep_password' => 'sometimes|boolean',
            // Se excluye si no es privada. Si es privada, es requerida a menos que keep_password sea true.
            'password' => 'exclude_if:keep_password,true|exclude_unless:is_private,true|required|string|min:8|max:128',
            'turn_timeout' => 'required|integer|min:60|max:120',
            'can_invite'   => 'sometimes|boolean',
            'is_debug'     => [
                'sometimes',
                'boolean',
                function ($attribute, $value, $fail) {
                    if ($value && $this->user()?->role !== 'admin') {
                        $fail(__('forms.solo_administradores_pueden_crear'));
                    }
                },
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => __('forms.nombre_sala_obligatorio'),
            'name.string' => __('forms.nombre_sala_no_tiene'),
            'name.min' => __('forms.nombre_sala_debe_tener'),
            'name.max' => __('forms.nombre_sala_no_puede'),

            'max_players.required' => __('forms.numero_maximo_jugadores_obligatorio'),
            'max_players.integer' => __('forms.numero_maximo_jugadores_no'),
            'max_players.min' => __('forms.sala_debe_permitir_menos'),
            'max_players.max' => __('forms.sala_no_puede_permitir'),

            'is_private.required' => __('forms.debes_indicar_si_sala'),
            'is_private.boolean' => __('forms.campo_privacidad_no_tiene'),

            'password.required_unless' => __('forms.contrasena_obligatoria_si_no'),
            'password.min' => __('forms.contrasena_debe_tener_menos'),
            'password.max' => __('forms.contrasena_no_puede_superar'),

            'turn_timeout.required' => __('forms.tiempo_turno_obligatorio'),
            'turn_timeout.integer' => __('forms.tiempo_turno_no_tiene'),
            'turn_timeout.min' => __('forms.tiempo_turno_debe_ser'),
            'turn_timeout.max' => __('forms.tiempo_turno_no_puede'),
        ];
    }
}
