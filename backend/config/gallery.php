<?php
// config/gallery.php
// Nombre y descripción de cada extra, en lang/{idioma}/gallery.php

return [
    // Logros que pide cada extra, repartidos sobre los 40 que hay (config/game/achievements.php):
    // el último llega con el 75 %. Si cambia mucho el número de logros, reajústalos.
    'extras' => [
        [
            'id' => 1, // Partidas en 0.1
            'achievements_required' => 3,
            'image' => 'extras/v01-game-ui.webp',
        ],
        [
            'id' => 2, // Plan de roles
            'achievements_required' => 6,
            'images' => [
                'extras/roles-plan-1.webp',
                'extras/roles-plan-2.webp',
                'extras/roles-plan-3.webp',
                'extras/roles-plan-4.webp',
                'extras/roles-plan-5.webp',
            ],
            'image' => null,
        ],
        [
            'id' => 3, // Bocetos de los roles
            'achievements_required' => 9,
            'image' => 'extras/roles-sketch.webp',
        ],
        [
            'id' => 4, // Prueba diseño 0.2
            'achievements_required' => 12,
            'image' => 'extras/v02-ui-test.webp',
        ],
        [
            'id' => 5, // Boceto partidas 0.2
            'achievements_required' => 18,
            'image' => 'extras/v02-game-sketch.webp',
        ],
        [
            'id' => 6, // Partidas 0.2
            'achievements_required' => 24,
            'image' => 'extras/v02-game-ui.webp',
        ],
        [
            'id' => 7, // Sala de espera descartada
            'achievements_required' => 30,
            'image' => 'extras/discarded-waiting-page.webp',
        ],
    ],
];
