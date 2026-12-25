<?php
// lang/es/cards.php
// Textos de las cartas, por el id de config/game/cards.php. El nombre se repite en la web
// (frontend/src/locales/es/game.json, grupo «cards»): tests/Feature/TextsTest.php avisa si no coinciden.

return [
    1 => [
        'name'        => 'Ataque',
        'description' => 'Inflige 1 punto de estrés a un oponente vivo dentro de tu rango de visión.',
        'lore'        => 'Al contable le cayó una grapadora en la cabeza.',
    ],
    2 => [
        'name'        => 'Té',
        'description' => 'Reduce tu propio estrés en 1 punto.',
        'lore'        => 'Tomas una taza de té y te lo bebes tranquilamente entre todo el caos de la oficina. Te sientes tan británico que podrías robar artefactos egipcios.',
    ],
    3 => [
        'name'        => 'Evasión',
        'description' => 'Evita un ataque contra ti.',
        'lore'        => 'Si lo piensas bien, los impuestos son un ataque contra tu persona.',
    ],
    4 => [
        'name'        => 'Robo',
        'description' => 'Roba una carta aleatoria de la mano de un oponente.',
        'lore'        => 'Pensaba que el nombre del tupper era el nombre del plato...',
    ],
    5 => [
        'name'        => 'Escudo',
        'description' => 'Bloquea el siguiente ataque que recibas.',
        'lore'        => '"¡Escudo para siempre, me rebota todo!"',
    ],
    6 => [
        'name'        => 'Laxante',
        'description' => 'Bloquea el siguiente turno de un rival. El jugador afectado tiene un 25% de probabilidad de evadir el bloqueo en su turno.',
        'lore'        => '¡Código marrón, código marrón!',
    ],
    7 => [
        'name'        => 'Inspección Sorpresa',
        'description' => 'Ataca a todos los oponentes vivos a la vez.',
        'lore'        => 'Una presencia terrorífica ha entrado en la sala...',
    ],
    8 => [
        'name'        => 'Viernes de Cañas',
        'description' => 'Cura a todos los jugadores vivos 1 punto de estrés, tú incluido.',
        'lore'        => 'Sin tele y sin cerveza, todos pierden la cabeza.',
    ],
    9 => [
        'name'        => 'Sabotaje',
        'description' => 'Obliga a un rival a descartar una carta de su mano.',
        'lore'        => '"¡Es que no quedaba más papel higiénico!"',
    ],
    10 => [
        'name'        => 'Catalejo',
        'description' => 'Te da +1 punto de rango de visión.',
        'lore'        => 'Ahh, por eso les llaman piratas informáticos...',
    ],
    11 => [
        'name'        => 'Teletrabajo',
        'description' => 'Los jugadores te ven a +1 de distancia.',
        'lore'        => 'Llevas 3 horas jugando y el único "trabajo" que has hecho es avisar por el chat de la empresa que estás en línea.',
    ],
    12 => [
        'name'        => 'Recorte',
        'description' => 'Descarta una pasiva a elegir de cualquier oponente.',
        'lore'        => 'Te han recortado hasta la ropa... Esto sí que es un corte de manga.',
    ],
    13 => [
        'name'        => 'Riñonera',
        'description' => 'Aumenta tu límite máximo de cartas en la mano en 1.',
        'lore'        => '"¡Mirad qué pedazo riñonera me he traído! Son las bragas de mi mujer."',
    ],
    14 => [
        'name'        => 'Suerte',
        'description' => 'Al inicio de tu turno, tienes un 50% de probabilidad de tomar una carta extra.',
        'lore'        => 'Es la 10.ª rifa de la oficina que has ganado este año.',
    ],
    15 => [
        'name'        => 'Monos Locos',
        'description' => 'Roba cartas a todos los oponentes vivos. El robo es mayor cuantas menos jugadores queden (máximo 3 por jugador).',
        'lore'        => 'Monos entrenados en Gibraltar con un solo propósito: robar. Libéralos y contempla el arte del carterismo en su máximo esplendor.',
    ],
    16 => [
        'name'        => 'Lanzapatatas 3000',
        'description' => 'Permite realizar ataques básicos ilimitados (solo a distancia 1).',
        'lore'        => 'Artillería pesada: un prototipo secreto que devoraba el 70% de los ingresos mensuales de la empresa. Las patatas que usa de munición son extremadamente peligrosas.',
    ],
    17 => [
        'name'        => 'Resurrección',
        'description' => 'Revive a un jugador eliminado con 2 puntos de vida.',
        'lore'        => 'El poder divino del cura Don José Manuel ha bendecido a tu compañero y lo ha traído de vuelta a la empresa. Solo necesitaba un plus de transporte.',
    ],
];
