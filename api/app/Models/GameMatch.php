<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GameMatch extends Model
{
    use HasFactory;

    // A tabela chama-se 'matches' (plural correto em inglês)
    protected $table = 'matches';

    // Colunas preenchíveis baseadas no PDF [cite: 226-241]
    protected $fillable = [
        'type',             // '3' ou '9'
        'player1_user_id',
        'player2_user_id',
        'winner_user_id',
        'loser_user_id',
        'status',           // 'Pending', 'Playing', 'Ended', 'Interrupted'
        'stake',            // Aposta em moedas (min 3)
        'began_at',
        'ended_at',
        'total_time',
        'player1_marks',    // Marcas (0-4)
        'player2_marks',
        'player1_points',   // Pontos acumulados de todos os jogos
        'player2_points',
        'custom',           // JSON para dados extra
    ];

    protected $casts = [
        'began_at' => 'datetime',
        'ended_at' => 'datetime',
        'total_time' => 'float',
        'stake' => 'integer',
        'custom' => 'array',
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

    // Uma Match (Partida) tem vários Games (Jogos)
    public function games(): HasMany
    {
        return $this->hasMany(Game::class, 'match_id');
    }
}
