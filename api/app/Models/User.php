<?php

namespace App\Models;

use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    /**
     * G1/G5: Atributos preenchíveis em massa.
     * Inclui campos para o sistema de moedas e controlo administrativo.
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'nickname',
        'type',                  // 'P' (Player) ou 'A' (Admin)
        'blocked',               // 0 ou 1
        'photo_avatar_filename',
        'coins_balance',         // G2: Saldo atualizado via transações
        'custom',                // JSON para metadados extra
    ];

    /**
     * NF7: Atributos omitidos em respostas JSON por segurança.
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Conversão de tipos (Casts).
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'blocked' => 'boolean',
            'coins_balance' => 'integer',
            'custom' => 'array',
        ];
    }

    // --- RELACIONAMENTOS ---

    /**
     * G2: Histórico de transações (Créditos e Débitos).
     */
    public function coinTransactions(): HasMany
    {
        return $this->hasMany(CoinTransaction::class, 'user_id');
    }

    /**
     * G2: Detalhes das compras de moedas (Euros -> Moedas).
     */
    public function coinPurchases(): HasMany
    {
        return $this->hasMany(CoinPurchase::class, 'user_id');
    }

    /**
     * G4: Jogos iniciados pelo utilizador.
     */
    public function gamesAsPlayer1(): HasMany
    {
        return $this->hasMany(Game::class, 'player1_user_id');
    }

    /**
     * G4: Jogos onde participou como convidado.
     */
    public function gamesAsPlayer2(): HasMany
    {
        return $this->hasMany(Game::class, 'player2_user_id');
    }

    /**
     * G4: Partidas (sets de jogos) ganhas.
     */
    public function wonMatches(): HasMany
    {
        return $this->hasMany(GameMatch::class, 'winner_user_id');
    }

    // --- MÉTODOS AUXILIARES ---

    /**
     * G5: Verifica privilégios administrativos.
     */
    public function isAdmin(): bool
    {
        return $this->type === 'A';
    }

    /**
     * G5: Verifica se o jogador pode realizar ações financeiras.
     * Administradores não podem ter moedas.
     */
    public function canHaveCoins(): bool
    {
        return $this->type === 'P';
    }
}
