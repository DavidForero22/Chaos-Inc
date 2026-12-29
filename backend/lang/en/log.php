<?php
// lang/en/log.php
// Match log, for tabs that don't understand the keys yet (App\Support\GameLog).
// The web uses its own texts: frontend/src/locales/{language}/game.json, "log" group, with these same keys.

return [
    'dodged'                => ':player dodged :attacker’s attack.',
    'took_damage'           => ':player didn’t dodge :attacker’s attack.',
    'attack_auto_resolved'  => ':player didn’t respond to the attack in time and took the hit.',
    'eliminated_by'         => ':target was eliminated by :killer.',
    'extra_card'            => ':player got lucky and drew an extra card.',
    'multi_attack_started'  => ':attacker has launched a mass attack.',
    'attacked_all'          => ':attacker attacked :targets.',
    'attacked_all_resolved' => ':attacker hurt everyone.',
    'shields_broken'        => ':shielders’s shield absorbed the damage and broke.',
    'multi_dodged'          => ':dodgers dodged the attack.',
    'challenge_success'     => ':player passed the luck test and can play their turn.',
    'challenge_fail'        => ':player failed the luck test and loses their turn.',
    'challenge_timeout'     => ':player didn’t answer the luck test in time and loses their turn.',
    'disconnected'          => ':player has disconnected.',
    'reconnected'           => ':player has reconnected.',
    'discarded'             => ':player discarded :count cards.',
    'perks_discarded'       => ':player discarded their equipment: :perks.',
    'time_out'              => ':player has run out of time.',
];
