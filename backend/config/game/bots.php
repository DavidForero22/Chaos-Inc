<?php
// config/game/bots.php
// Compañeros controlados por el servidor: cómo se llaman, qué carácter tienen y a qué ritmo juegan.

return [
    // Por género, para que el nombre vaya con el personaje
    'names' => [
        'hombre' => ['Ramón', 'Eusebio', 'Fermín', 'Anselmo', 'Paco', 'Nicanor', 'Gonzalo', 'Tomás'],
        'mujer'  => ['Chelo', 'Marisa', 'Paqui', 'Remedios', 'Begoña', 'Loli', 'Amparo', 'Rosario'],
    ],

    /*
     * frankness: cuánto se le nota lo que quiere mientras disimula (1, lo normal)
     * grudge:    cuánto pesa cada golpe recibido al elegir a quién perjudicar
     * holds:     de cada 100 turnos en los que disimula, en cuántos no ataca
     * nerve:     cuánto riesgo acepta con las cartas que afectan a todos
     */
    'tempers' => [
        'prudente'  => ['frankness' => 0.8, 'grudge' => 0.1, 'holds' => 35, 'nerve' => 0.0],
        'rencoroso' => ['frankness' => 1.0, 'grudge' => 0.5, 'holds' => 10, 'nerve' => 0.1],
        'impulsivo' => ['frankness' => 1.5, 'grudge' => 0.2, 'holds' => 0,  'nerve' => 0.4],
    ],

    // Franqueza en las rondas 1, 2 y 3. Desde la cuarta juegan sin disimular
    'bluff' => [0.1, 0.2, 0.45],

    // Segundos entre jugadas; con las personas ya eliminadas, a cámara rápida
    'pace'      => 2,
    'fast_pace' => 1,

    // Si la persona no cierra la hoja de su rol, la partida arranca sola pasado este tiempo
    'start_wait' => 45,

    // En una sala con más gente la partida no espera a nadie: este es el margen para mirar el rol
    'role_wait' => 12,
];
