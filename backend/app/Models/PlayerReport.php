<?php
// app/Models/PlayerReport.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlayerReport extends Model
{
    public const REASONS = ['insults', 'cheating', 'abandon', 'name', 'avatar', 'other'];

    protected $fillable = [
        'reporter_id',
        'reporter_name',
        'reported_user_id',
        'reported_name',
        'game_id',
        'room_id',
        'reason',
        'comment',
        'status',
        'resolved_by',
        'resolved_at',
        'resolution_note',
    ];

    protected function casts(): array
    {
        return ['resolved_at' => 'datetime'];
    }

    public function reporter()
    {
        return $this->belongsTo(User::class, 'reporter_id');
    }

    public function reported()
    {
        return $this->belongsTo(User::class, 'reported_user_id');
    }

    public function resolver()
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }
}
