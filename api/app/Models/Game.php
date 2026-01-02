<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Game extends Model
{
    use HasFactory;

    /**
     * O projeto exige o uso de Timestamps personalizados ou manuais.
     * Conforme o esquema, usamos 'began_at' e 'ended_at'.
     */
    public $timestamps = true; // Mantemos para created_at/updated_at do Laravel

    /**
     * G3/G4: Atributos preenchíveis em massa.
     * Reflete a estrutura oficial da tabela 'games'.
     */
    protected $fillable = [
        'type',            // ENUM('3', '9')
        'status',          // ENUM('PE', 'PL', 'E', 'I')
        'began_at',        // Início do jogo
        'ended_at',        // Fim do jogo
        'player1_user_id', // Criador/Jogador 1
        'player2_user_id', // Adversário/Jogador 2
        'winner_user_id',  // ID do vencedor
        'loser_user_id',   // ID do derrotado
        'player1_points',  // Pontos do P1 (0-120)
        'player2_points',  // Pontos do P2 (0-120)
        'total_time',      // Duração em segundos
        'match_id',        // Associado a uma partida (opcional)
        'custom',          // JSON para dados extra
        'is_draw',         // Booleano para empates
    ];

    /**
     * Conversão de tipos (Casts) para garantir integridade.
     */
    protected function casts(): array
    {
        return [
            'began_at' => 'datetime',
            'ended_at' => 'datetime',
            'player1_points' => 'integer',
            'player2_points' => 'integer',
            'total_time' => 'float',
            'is_draw' => 'boolean',
            'custom' => 'array',
        ];
    }

    // --- RELACIONAMENTOS ---

    /**
     * G4/G5: Relacionamentos com Users.
     * Usamos withTrashed() para preservar o histórico se a conta for apagada.
     */
    public function player1(): BelongsTo
    {
        return $this->belongsTo(User::class, 'player1_user_id')->withTrashed();
    }

    public function player2(): BelongsTo
    {
        return $this->belongsTo(User::class, 'player2_user_id')->withTrashed();
    }

    public function winner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'winner_user_id')->withTrashed();
    }

    public function loser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'loser_user_id')->withTrashed();
    }

    /**
     * Relação com a Partida (Match).
     */
    public function gameMatch(): BelongsTo
    {
        return $this->belongsTo(GameMatch::class, 'match_id');
    }

    /**
     * G2: Transações financeiras geradas por este jogo.
     */
    public function transactions(): HasMany
    {
        return $this->hasMany(CoinTransaction::class, 'game_id');
    }
}
