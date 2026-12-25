<?php
// config/game/cards.php
// Datos de cada carta. Su nombre, descripción y texto de ambiente están en lang/{idioma}/cards.php;
// base_name, en español, es solo para la administración.

return [
    'cards' => [
        // ─── 1. ATACAR  ───────────────────────────────
        [
            'id'           => 1,
            'type'         => 'attack',
            'target'       => 'opponent',
            'base_name'    => 'Ataque',
            'icons'        => ['opponent', 'attack'],
            'count'        => 28,
            'image'        => 'attack.png',
            'category'     => 'normal',
        ],

        // ─── 2. CURAR  ────────────────────────────────
        [
            'id'           => 2,
            'type'         => 'heal',
            'target'       => 'self',
            'base_name'    => 'Té',
            'icons'        => ['self', 'heal'],
            'count'        => 7,
            'image'        => 'heal.png',
            'category'     => 'normal',
        ],

        // ─── 3. ESQUIVAR  ─────────────────────────────
        [
            'id'           => 3,
            'type'         => 'default',
            'target'       => 'self',
            'base_name'    => 'Evasión',
            'icons'        => ['self', 'dodge'],
            'count'        => 11,
            'image'        => 'dodge.png',
            'category'     => 'normal',
        ],

        // ─── 4. ROBAR  ──────────────────────────────
        [
            'id'           => 4,
            'type'         => 'default',
            'target'       => 'opponent',
            'base_name'    => 'Robo',
            'icons'        => ['opponent', 'steal'],
            'count'        => 5,
            'image'        => 'steal.png',
            'category'     => 'normal',
        ],

        // ─── 5. ESCUDO  ────────────────────────────────
        [
            'id'           => 5,
            'type'         => 'perk',
            'target'       => 'self',
            'base_name'    => 'Escudo',
            'icons'        => ['self', 'perk'],
            'count'        => 4,
            'image'        => 'shield.png',
            'category'     => 'normal',
        ],

        // ─── 6. BLOQUEO  ────────────────────────────
        [
            'id'           => 6,
            'type'         => 'default',
            'target'       => 'opponent',
            'base_name'    => 'Laxante',
            'icons'        => ['opponent', 'block'],
            'count'        => 4,
            'image'        => 'block.png',
            'category'     => 'normal',
        ],

        // ─── 7. ATAQUE MASIVO  ──────────────────────
        [
            'id'           => 7,
            'type'         => 'attack',
            'target'       => 'opponents',
            'base_name'    => 'Inspección Sorpresa',
            'icons'        => ['opponents', 'attack'],
            'count'        => 6,
            'image'        => 'multi_attack.png',
            'category'     => 'normal',
        ],

        // ─── 8. CURACIÓN MASIVA  ────────────────────
        [
            'id'           => 8,
            'type'         => 'heal',
            'target'       => 'all',
            'base_name'    => 'Viernes de Cañas',
            'icons'        => ['all', 'heal'],
            'count'        => 3,
            'image'        => 'multi_heal.png',
            'category'     => 'normal',
        ],

        // ─── 9. SABOTAJE  ────────────────────
        [
            'id'           => 9,
            'type'         => 'default',
            'target'       => 'opponent',
            'base_name'    => 'Sabotaje',
            'icons'        => ['opponent', 'discard'],
            'count'        => 6,
            'image'        => 'discard.png',
            'category'     => 'normal',
        ],

        // ─── 10. VISIÓN  ───────────────────────────────
        [
            'id'           => 10,
            'type'         => 'perk',
            'target'       => 'self',
            'base_name'    => 'Catalejo',
            'icons'        => ['self', 'perk'],
            'count'        => 3,
            'image'        => 'vision.png',
            'category'     => 'normal',
        ],

        // ─── 11. LEJANÍA  ──────────────────────────────
        [
            'id'           => 11,
            'type'         => 'perk',
            'target'       => 'self',
            'base_name'    => 'Teletrabajo',
            'icons'        => ['self', 'perk'],
            'count'        => 3,
            'image'        => 'distance.png',
            'category'     => 'normal',
        ],

        // ─── 12. RECORTE  ──────────────────────────
        [
            'id'           => 12,
            'type'         => 'default',
            'target'       => 'opponent',
            'base_name'    => 'Recorte',
            'icons'        => ['opponent', 'discard'],
            'count'        => 8,
            'image'        => 'clean.png',
            'category'     => 'normal',
        ],

        // ─── 13. ALMACÉN  ──────────────────────────────
        [
            'id'           => 13,
            'type'         => 'perk',
            'target'       => 'self',
            'base_name'    => 'Riñonera',
            'icons'        => ['self', 'perk'],
            'count'        => 3,
            'image'        => 'storage.png',
            'category'     => 'normal',
        ],

        // ─── 14. SUERTE  ───────────────────────────────
        [
            'id'           => 14,
            'type'         => 'perk',
            'target'       => 'self',
            'base_name'    => 'Suerte',
            'icons'        => ['self', 'perk'],
            'count'        => 3,
            'image'        => 'luck.png',
            'category'     => 'normal',
        ],

        // ─── 15. MONOS LOCOS ──────────────────
        [
            'id'               => 15,
            'type'             => 'default',
            'target'           => 'opponents',
            'base_name'        => 'Monos Locos',
            'icons'            => ['opponents', 'steal'],
            'count'            => 1,
            'image'            => 'monkeys.png',
            'category'         => 'chaotic',
        ],
        // ─── 16. LANZAPATATAS 3000 ──────────────────────
        [
            'id'               => 16,
            'type'             => 'perk',
            'target'           => 'self',
            'base_name'        => 'Lanzapatatas 3000',
            'icons'            => ['self', 'perk'],
            'count'            => 1,
            'image'            => 'potato_launcher.png',
            'category'         => 'chaotic',
        ],
        // ─── 17. RESURRECCIÓN ─────
        [
            'id'               => 17,
            'type'             => 'default',
            'target'           => 'opponent',
            'base_name'        => 'Resurrección',
            'icons'            => ['opponent', 'heal'],
            'count'            => 1,
            'image'            => 'revive.png',
            'category'         => 'chaotic',
        ],
    ]
];
