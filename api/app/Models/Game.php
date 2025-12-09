<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Game extends Model
{
    use HasFactory, SoftDeletes;

    // Campos definidos no PDF Página 10 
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
        'custom'
    ];

    protected $casts = [
        'began_at' => 'datetime',
        'ended_at' => 'datetime',
        'is_draw' => 'boolean',
        'custom' => 'array'
    ];

    // --- RELAÇÕES ---

    public function player1()
    {
        return $this->belongsTo(User::class, 'player1_user_id');
    }

    public function player2()
    {
        return $this->belongsTo(User::class, 'player2_user_id');
    }

    public function winner()
    {
        return $this->belongsTo(User::class, 'winner_user_id');
    }

    // --- SCOPES (Filtros Reutilizáveis) ---

    // Filtra apenas jogos que são Multiplayer (têm player 2 e não são contra bot)
    // Assumimos que jogos contra Bot ou não têm ID ou têm um ID específico. 
    // O PDF diz que "Anonymous users can only play single-player"[cite: 309].
    // Jogos multiplayer exigem utilizadores registados[cite: 312].
    public function scopeMultiplayer($query)
    {
        return $query->whereNotNull('player1_user_id')
                     ->whereNotNull('player2_user_id');
    }

    // Filtra apenas jogos terminados
    public function scopeEnded($query)
    {
        return $query->where('status', 'Ended');
    }
}