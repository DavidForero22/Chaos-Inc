<?php
// lang/en/validation.php
// Messages for the rules the API uses. Any missing one falls back to the Laravel default.

return [
    'array'            => ':Attribute isn’t in a valid format.',
    'boolean'          => ':Attribute must be yes or no.',
    'confirmed'        => ':Attribute doesn’t match the confirmation.',
    'current_password' => 'The password is incorrect.',
    'date'             => ':Attribute isn’t a valid date.',
    'email'            => ':Attribute isn’t a valid email address.',
    'exists'           => ':Attribute doesn’t exist.',
    'in'               => ':Attribute isn’t a valid option.',
    'integer'          => ':Attribute must be a whole number.',
    'max'              => [
        'array'   => ':Attribute can’t have more than :max items.',
        'file'    => ':Attribute can’t be larger than :max KB.',
        'numeric' => ':Attribute can’t be greater than :max.',
        'string'  => ':Attribute can’t be longer than :max characters.',
    ],
    'min'              => [
        'array'   => ':Attribute must have at least :min items.',
        'file'    => ':Attribute must be at least :min KB.',
        'numeric' => ':Attribute must be at least :min.',
        'string'  => ':Attribute must be at least :min characters.',
    ],
    'numeric'          => ':Attribute must be a number.',
    'regex'            => ':Attribute isn’t in a valid format.',
    'required'         => ':Attribute is required.',
    'required_if'      => ':Attribute is required.',
    'required_with'    => ':Attribute is required.',
    'required_without' => ':Attribute is required.',
    'string'           => ':Attribute must be text.',
    'unique'           => ':Attribute is already in use.',

    // ":Attribute" adds the initial capital
    'attributes' => [
        'card_id'          => 'the card field',
        'card_ids'         => 'the cards field',
        'comment'          => 'the comment',
        'days'             => 'the number of days',
        'email'            => 'the email',
        'hours'            => 'the number of hours',
        'max_players'      => 'the number of players',
        'message'          => 'the message',
        'name'             => 'the name',
        'note'             => 'the note text',
        'password'         => 'the password field',
        'reason'           => 'the reason',
        'reported_name'    => 'the player’s name',
        'reported_user_id' => 'the player',
        'role'             => 'the role',
        'status'           => 'the status',
        'turn_timeout'     => 'the time per turn',
        'username'         => 'the username',
    ],
];
