<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Game extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'games';

    /**
     * Campos que podem ser preenchidos via create()
     * Isto resolve o erro 500 de Mass Assignment.
     */
    protected $fillable = [
        'type',             // '3' ou '9'
        'player1_user_id',
        'player2_user_id',
        'is_draw',
        'winner_user_id',
        'loser_user_id',
        'match_id',
        'status',           // 'PE', 'PL', 'E', 'I'
        'began_at',
        'ended_at',
        'total_time',
        'player1_points',
        'player2_points',
        'custom'            // JSON
    ];

    /**
     * Casts para garantir tipos corretos
     */
    protected $casts = [
        'began_at' => 'datetime',
        'ended_at' => 'datetime',
        'is_draw' => 'boolean',
        'custom' => 'array',
        'total_time' => 'float',
    ];

    // --- RELAÇÕES ---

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
        // Certifica-te que o model 'GameMatch' existe na pasta Models.
        // Se o ficheiro se chamar apenas 'Match.php', altera aqui para Match::class
        return $this->belongsTo(GameMatch::class, 'match_id');
    }

    // --- SCOPES ---

    public function scopeMultiplayer($query)
    {
        return $query->whereNotNull('player1_user_id')
            ->whereNotNull('player2_user_id');
    }

    public function scopeEnded($query)
    {
        return $query->where('status', 'Ended')
            ->orWhere('status', 'E'); // Compatibilidade extra
    }
}
