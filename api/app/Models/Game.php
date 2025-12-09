<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Game extends Model
{
    use HasFactory;

    protected $table = 'games';

    protected $fillable = [
        'type',             // '3' ou '9'
        'player1_user_id',
        'player2_user_id',
        'is_draw',
        'winner_user_id',
        'loser_user_id',
        'match_id',
        'status',           // 'Pending', 'Playing', 'Ended', 'Interrupted'
        'began_at',
        'ended_at',
        'total_time',
        'player1_points',
        'player2_points',
        'custom',           // JSON: Deck, Mãos, Trunfo, Estado da mesa
    ];

    protected $casts = [
        'is_draw' => 'boolean',
        'began_at' => 'datetime',
        'ended_at' => 'datetime',
        'total_time' => 'float',
        'custom' => 'array', // Converte automaticamente JSON <-> Array PHP
    ];

    // --- Relações ---

    public function player1(): BelongsTo
    {
        return $this->belongsTo(User::class, 'player1_user_id');
    }

    public function player2(): BelongsTo
    {
        return $this->belongsTo(User::class, 'player2_user_id');
    }

    public function winner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'winner_user_id');
    }

    public function match(): BelongsTo
    {
        // Nota: O modelo deve chamar-se 'Match' para a tabela 'matches'
        return $this->belongsTo(GameMatch::class, 'match_id');
    }
}
