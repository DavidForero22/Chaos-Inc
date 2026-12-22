<?php
// config/moderation.php

/*
|--------------------------------------------------------------------------
| Moderación de nombres
|--------------------------------------------------------------------------
| Palabras que, si aparecen dentro de un nombre de usuario, lo mandan a la
| cola de revisión de la administración. La comparación ignora mayúsculas,
| tildes y sustituciones típicas (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s).
| No bloquea nada por sí sola: solo avisa para que alguien lo revise.
*/

return [
    'blocked_words' => [
        // Español
        'puta', 'puto', 'putas', 'mierda', 'cabron', 'gilipollas', 'capullo',
        'polla', 'coño', 'cono', 'joder', 'follar', 'maricon', 'zorra',
        'subnormal', 'retrasado', 'mongolo', 'imbecil', 'idiota', 'pajero',
        'hijoputa', 'malparido', 'culero', 'pendejo', 'verga',
        // Inglés
        'fuck', 'shit', 'bitch', 'cunt', 'dick', 'whore', 'slut', 'retard',
        // Odio
        'nazi', 'hitler', 'heil', 'kkk',
    ],
];
