<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CoinTransactionType extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * Tabela associada ao modelo.
     */
    protected $table = 'coin_transaction_types';

    /**
     * Esta tabela utiliza a coluna 'deleted_at' para integridade histórica.
     * Os timestamps padrão (created_at/updated_at) não são exigidos pelo esquema.
     */
    public $timestamps = false;

    /**
     * Atributos preenchíveis em massa.
     * NF6: Validação de tipos permitidos: 'C' (Crédito) ou 'D' (Débito).
     */
    protected $fillable = [
        'name',   // ex: 'Bonus', 'Coin purchase', 'Game fee', 'Match payout'
        'type',   // 'C' (Credit) ou 'D' (Debit)
        'custom', // Metadados extra em formato JSON
    ];

    /**
     * Conversão de tipos (Casts).
     */
    protected function casts(): array
    {
        return [
            'custom' => 'array',
            'deleted_at' => 'datetime',
        ];
    }

    // --- RELACIONAMENTOS ---

    /**
     * G2: Todas as transações financeiras associadas a este tipo específico.
     */
    public function transactions(): HasMany
    {
        return $this->hasMany(CoinTransaction::class, 'coin_transaction_type_id');
    }

    // --- MÉTODOS AUXILIARES ---

    /**
     * G2: Verifica se o tipo representa um aumento no saldo do jogador ('C').
     */
    public function isCredit(): bool
    {
        return $this->type === 'C';
    }

    /**
     * G2: Verifica se o tipo representa uma redução no saldo do jogador ('D').
     */
    public function isDebit(): bool
    {
        return $this->type === 'D';
    }
}
