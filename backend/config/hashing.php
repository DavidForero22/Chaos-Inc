<?php

return [

    'driver' => env('HASH_DRIVER', 'argon2id'),

    // Solo para comprobar contraseñas antiguas
    'bcrypt' => [
        'rounds' => env('BCRYPT_ROUNDS', 12),
        'verify' => false,
    ],

    // Mínimos de OWASP: 19 MiB, 2 pasadas y 1 hilo
    'argon' => [
        'memory'  => (int) env('ARGON_MEMORY', 19456),
        'threads' => (int) env('ARGON_THREADS', 1),
        'time'    => (int) env('ARGON_TIME', 2),
        // Acepta las guardadas con bcrypt, que pasan a Argon2id al iniciar sesión
        'verify'  => false,
    ],

    'rehash_on_login' => true,

];
