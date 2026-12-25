<?php
// lang/es/validation.php
// Avisos de las reglas que usa la API. Si falta alguna, Laravel recurre a la versión en inglés.

return [
    'array'            => ':Attribute no tiene un formato válido.',
    'boolean'          => ':Attribute debe ser sí o no.',
    'confirmed'        => ':Attribute no coincide con la confirmación.',
    'current_password' => 'La contraseña no es correcta.',
    'date'             => ':Attribute no es una fecha válida.',
    'email'            => ':Attribute no es un correo válido.',
    'exists'           => ':Attribute no existe.',
    'in'               => ':Attribute no es una opción válida.',
    'integer'          => ':Attribute debe ser un número entero.',
    'max'              => [
        'array'   => ':Attribute no puede tener más de :max elementos.',
        'file'    => ':Attribute no puede pesar más de :max KB.',
        'numeric' => ':Attribute no puede ser mayor que :max.',
        'string'  => ':Attribute no puede superar :max caracteres.',
    ],
    'min'              => [
        'array'   => ':Attribute debe tener al menos :min elementos.',
        'file'    => ':Attribute debe pesar al menos :min KB.',
        'numeric' => ':Attribute debe ser como mínimo :min.',
        'string'  => ':Attribute debe tener al menos :min caracteres.',
    ],
    'numeric'          => ':Attribute debe ser un número.',
    'regex'            => ':Attribute no tiene un formato válido.',
    'required'         => ':Attribute es obligatorio.',
    'required_if'      => ':Attribute es obligatorio.',
    'required_with'    => ':Attribute es obligatorio.',
    'required_without' => ':Attribute es obligatorio.',
    'string'           => ':Attribute debe ser un texto.',
    'unique'           => ':Attribute ya está en uso.',

    // «:Attribute» pone la mayúscula inicial
    'attributes' => [
        'card_id'          => 'el campo carta',
        'card_ids'         => 'el campo cartas',
        'comment'          => 'el comentario',
        'days'             => 'el número de días',
        'email'            => 'el correo electrónico',
        'hours'            => 'el número de horas',
        'max_players'      => 'el número de jugadores',
        'message'          => 'el mensaje',
        'name'             => 'el nombre',
        'note'             => 'el texto de la nota',
        'password'         => 'el campo contraseña',
        'reason'           => 'el motivo',
        'reported_name'    => 'el nombre del jugador',
        'reported_user_id' => 'el jugador',
        'role'             => 'el rol',
        'status'           => 'el estado',
        'turn_timeout'     => 'el tiempo por turno',
        'username'         => 'el nombre de usuario',
    ],
];
