<?php

return [
    // Logros que pide cada extra, repartidos sobre los 40 que hay (config/game/achievements.php):
    // el último llega con el 75 %. Si cambia mucho el número de logros, reajústalos.
    'extras' => [
        [
            'id' => 1,
            'name' => 'Partidas en 0.1',
            'description' => 'El diseño de las partidas en la versión 0.1. Pese a que era muy genérico (ya que estaba trabajando principalmente en la lógica del juego), algunos elementos de la interfaz se parecen a los de la versión final.',
            'achievements_required' => 3,
            'image' => 'extras/v01-game-ui.webp',
        ],
        [
            'id' => 2,
            'name' => 'Plan de roles',
            'description' => 'Primeras ideas sobre los roles y sus características. Este fue el documento que le entregué a mi amigo para dibujarlos.',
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
            'id' => 3,
            'name' => 'Bocetos de los roles',
            'description' => 'Dibujos preliminares de los personajes principales.',
            'achievements_required' => 9,
            'image' => 'extras/roles-sketch.webp',
        ],
        [
            'id' => 4,
            'name' => 'Prueba diseño 0.2',
            'description' => 'Boceto de lo que sería la interfaz final del sitio web. Fue descartada rápidamente y reemplazada por la libreta y el fondo de mesa que hay ahora mismo.',
            'achievements_required' => 12,
            'image' => 'extras/v02-ui-test.webp',
        ],
        [
            'id' => 5,
            'name' => 'Boceto partidas 0.2',
            'description' => 'Dibujo de lo que serían las partidas con el diseño definitivo. Quería que los elementos estuviesen relacionados con objetos de oficina.',
            'achievements_required' => 18,
            'image' => 'extras/v02-game-sketch.webp',
        ],
        [
            'id' => 6,
            'name' => 'Partidas 0.2',
            'description' => 'Interfaz todavía en desarrollo de las partidas. Hubo varios elementos que se reubicaron o se rediseñaron por completo, mientras que otros se mantuvieron parecidos con el tiempo.',
            'achievements_required' => 24,
            'image' => 'extras/v02-game-ui.webp',
        ],
        [
            'id' => 7,
            'name' => 'Sala de espera descartada',
            'description' => 'Una página dedicada a la sala de espera que finalmente no se usó en el juego final, siendo reemplazada por el menú desplegable que hacía la navegación mucho más cómoda.',
            'achievements_required' => 30,
            'image' => 'extras/discarded-waiting-page.webp',
        ],
    ],
];
