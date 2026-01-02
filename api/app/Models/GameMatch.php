<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GameMatch extends Model
{
    use HasFactory;

    /**
     * O nome da tabela é 'matches' conforme definido no esquema.
     */
    protected $table = 'matches';

    /**
     * Atributos preenchíveis em massa.
     * Inclui campos para o sistema de marcas (riscas) e stake (aposta).
     */
    protected $fillable = [
        'type',            // '3' ou '9' 
        'status',          // 'Pending', 'Playing', 'Ended', 'Interrupted' 
        'began_at',        // Início da partida
        'ended_at',        // Fim da partida
        'player1_user_id', // Criador da match
        'player2_user_id', // Quem aceitou o desafio
        'winner_user_id',  // Vencedor final
        'loser_user_id',   // Derrotado
        'player1_marks',   // Marcas acumuladas (alcançar 4 para ganhar)
        'player2_marks',   // Marcas acumuladas
        'player1_points',  // Pontos acumulados (ajuda em estatísticas)
        'player2_points',  // Pontos acumulados
        'total_time',      // Duração total em segundos
        'stake',           // Valor da aposta por jogador (mínimo 3, máx 100)
        'custom',          // JSON para dados extra
    ];

    /**
     * Conversão de tipos (Casts).
     * Nota: total_time é decimal(8,2) no BD.
     */
    protected function casts(): array
    {
        return [
            'began_at' => 'datetime',
            'ended_at' => 'datetime',
            'player1_marks' => 'integer',
            'player2_marks' => 'integer',
            'player1_points' => 'integer',
            'player2_points' => 'integer',
            'stake' => 'integer',
            'total_time' => 'float',
            'custom' => 'array',
        ];
    }

    // --- RELACIONAMENTOS ---

    /**
     * G3: Uma partida (Match) contém vários jogos (Games).
     */
    public function games(): HasMany
    {
        return $this->hasMany(Game::class, 'match_id');
    }

    /**
     * G1/G5: Jogadores associados. Usamos withTrashed() porque contas 
     * removidas com histórico devem ser preservadas (soft-delete).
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

    /**
     * G2: Transações financeiras desta partida. 
     * Crucial para auditar quem pagou o stake e quem recebeu o prémio.
     */
    public function transactions(): HasMany
    {
        return $this->hasMany(CoinTransaction::class, 'match_id');
    }
}