<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes; // Do G4 (Teu)
use Illuminate\Database\Eloquent\Relations\BelongsTo; // Do G3 (Colega)

class Game extends Model
{
    // Precisamos do SoftDeletes para o Admin (G5) e HasFactory para os testes
    use HasFactory, SoftDeletes; 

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
        'custom'            // JSON: Deck, Mãos, Trunfo, Estado da mesa
    ];

    protected $casts = [
        'began_at' => 'datetime',
        'ended_at' => 'datetime',
        'is_draw' => 'boolean',
        'custom' => 'array', // Converte automaticamente JSON <-> Array PHP
        'total_time' => 'float', // G3 usa float, vamos manter para compatibilidade
    ];

    // --- RELAÇÕES (Mantemos a tipagem forte do G3) ---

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

    // Adicionado pelo G3 (Necessário para a lógica de Partidas)
    public function match(): BelongsTo
    {
        // Nota: O modelo deve chamar-se 'GameMatch' (conforme descrição do PR) ou 'Match'
        // Verifica se o teu colega criou 'GameMatch.php' ou 'Match.php'.
        // O PR diz: "GameMatch.php created... renamed from Match". 
        // Por isso, aqui deve ser GameMatch::class
        return $this->belongsTo(GameMatch::class, 'match_id'); 
    }

    // --- SCOPES (Mantidos do G4 - Necessários para o Histórico) ---

    public function scopeMultiplayer($query)
    {
        return $query->whereNotNull('player1_user_id')
                     ->whereNotNull('player2_user_id');
    }

    public function scopeEnded($query)
    {
        return $query->where('status', 'Ended');
    }
}