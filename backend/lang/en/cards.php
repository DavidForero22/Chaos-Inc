<?php
// lang/en/cards.php
// Card texts, by the id in config/game/cards.php. The name is repeated on the web
// (frontend/src/locales/en/game.json, "cards" group): tests/Feature/TextsTest.php warns if they differ.

return [
    1 => [
        'name'        => 'Attack',
        'description' => 'Deals 1 point of stress to a living opponent within your sight range.',
        'lore'        => 'A stapler just happened to fall on the accountant’s head.',
    ],
    2 => [
        'name'        => 'Tea',
        'description' => 'Lowers your own stress by 1 point.',
        'lore'        => 'You sip a nice cup of tea while the office falls apart around you. You feel so British you could walk off with an Egyptian artefact or two.',
    ],
    3 => [
        'name'        => 'Dodge',
        'description' => 'Avoids an attack against you.',
        'lore'        => 'If you think about it, tax is an attack on your person.',
    ],
    4 => [
        'name'        => 'Theft',
        'description' => 'Steals a random card from an opponent’s hand.',
        'lore'        => 'I thought the name on the lunchbox was the name of the dish...',
    ],
    5 => [
        'name'        => 'Shield',
        'description' => 'Blocks the next attack you receive.',
        'lore'        => '“Shield on, no returns! Everything bounces off me!”',
    ],
    6 => [
        'name'        => 'Laxative',
        'description' => 'Blocks an opponent’s next turn. The affected player has a 25% chance of evading the block on their turn.',
        'lore'        => 'Code brown! Code brown!',
    ],
    7 => [
        'name'        => 'Inspection',
        'description' => 'Attacks all living opponents at once.',
        'lore'        => 'A terrifying presence has entered the room...',
    ],
    8 => [
        'name'        => 'Pints',
        'description' => 'Heals every living player by 1 point of stress, you included.',
        'lore'        => 'No TV and no beer make everyone go crazy.',
    ],
    9 => [
        'name'        => 'Sabotage',
        'description' => 'Forces an opponent to discard a card from their hand.',
        'lore'        => '“But we were out of loo roll!”',
    ],
    10 => [
        'name'        => 'Spyglass',
        'description' => 'Gives you +1 sight range.',
        'lore'        => 'Ohh, so that’s what they mean by software piracy...',
    ],
    11 => [
        'name'        => 'Working From Home',
        'description' => 'Players see you at +1 distance.',
        'lore'        => 'You’ve been playing for three hours, and the only “work” you’ve done is keep your chat status green.',
    ],
    12 => [
        'name'        => 'Cutbacks',
        'description' => 'Discards a passive of your choice from any opponent.',
        'lore'        => 'They’ve even cut your sleeves off. We’re not just short-staffed, we’re short-sleeved.',
    ],
    13 => [
        'name'        => 'Bum Bag',
        'description' => 'Raises your hand limit by 1.',
        'lore'        => '“Feast your eyes on this bum bag!” They’re my wife’s knickers.',
    ],
    14 => [
        'name'        => 'Luck',
        'description' => 'At the start of your turn, you have a 50% chance of drawing an extra card.',
        'lore'        => 'That’s the tenth office raffle you’ve won this year.',
    ],
    15 => [
        'name'        => 'Mad Monkeys',
        'description' => 'Steals cards from all living opponents. The fewer players left, the bigger the haul (3 per player at most).',
        'lore'        => 'Trained in Gibraltar with a single purpose: theft. Set them free and behold the art of pickpocketing at its finest.',
    ],
    16 => [
        'name'        => 'Spud Launcher',
        'description' => 'Lets you make unlimited basic attacks (at distance 1 only).',
        'lore'        => 'Heavy artillery: a secret prototype that swallowed 70% of the company’s monthly income. The spuds it fires are extremely dangerous.',
    ],
    17 => [
        'name'        => 'Resurrection',
        'description' => 'Revives an eliminated player with 2 health points.',
        'lore'        => 'The divine power of Father José Manuel has blessed your colleague and brought them back to the company. All it took was a travel allowance.',
    ],
];
