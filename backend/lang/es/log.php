<?php
// lang/es/log.php
// Registro de la partida, para las pestañas que aún no entienden las claves (App\Support\GameLog).
// La web usa sus propios textos: frontend/src/locales/{idioma}/game.json, grupo «log», con estas mismas claves.

return [
    'dodged'                => ':player ha esquivado el ataque de :attacker.',
    'took_damage'           => ':player no ha esquivado el ataque de :attacker.',
    'attack_auto_resolved'  => ':player no respondió a tiempo al ataque, ha sido dañado.',
    'eliminated_by'         => ':target ha sido eliminado por :killer.',
    'extra_card'            => ':player tuvo suerte y tomó una carta extra.',
    'multi_attack_started'  => ':attacker ha lanzado un ataque masivo.',
    'attacked_all'          => ':attacker ha atacado a :targets.',
    'attacked_all_resolved' => ':attacker ha dañado a todos.',
    'shields_broken'        => 'El escudo de :shielders absorbió el daño y se rompió.',
    'multi_dodged'          => ':dodgers esquivaron el ataque.',
    'challenge_success'     => ':player superó la prueba de suerte y puede jugar su turno.',
    'challenge_fail'        => ':player falló la prueba de suerte y pierde su turno.',
    'challenge_timeout'     => ':player no respondió a tiempo la prueba de suerte y pierde su turno.',
    'disconnected'          => ':player se ha desconectado.',
    'reconnected'           => ':player se ha reconectado.',
    'discarded'             => ':player ha descartado :count cartas.',
    'perks_discarded'       => ':player ha descartado su equipamiento: :perks.',
    'time_out'              => 'El tiempo de :player se ha agotado.',
];
