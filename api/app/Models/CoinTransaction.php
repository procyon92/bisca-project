<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class CoinTransaction extends Model
{
    use HasFactory;

    /**
     * Tabela associada ao modelo.
     */
    protected $table = 'coin_transactions';

    /**
     * Desativamos os timestamps padrão (created_at/updated_at).
     * A tabela utiliza 'transaction_datetime' conforme o esquema oficial.
     */
    public $timestamps = false;

    /**
     * Atributos preenchíveis em massa.
     */
    protected $fillable = [
        'user_id',
        'coin_transaction_type_id',
        'transaction_datetime',
        'coins',    // G2: Valor positivo para créditos, negativo para débitos.
        'game_id',  // G3: Associado a um jogo individual (ex: game fee).
        'match_id', // G3: Associado a uma partida (ex: match stake).
        'custom',
    ];

    /**
     * Conversão de tipos (Casts).
     */
    protected function casts(): array
    {
        return [
            'transaction_datetime' => 'datetime',
            'coins' => 'integer',
            'custom' => 'array',
        ];
    }

    // --- RELACIONAMENTOS ---

    /**
     * O utilizador proprietário da transação.
     * NF7: withTrashed() garante que o histórico financeiro não se perde se o user for removido.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id')->withTrashed();
    }

    /**
     * Define o tipo de transação (Crédito/Débito) e a sua origem.
     */
    public function transaction_type(): BelongsTo
    {
        return $this->belongsTo(CoinTransactionType::class, 'coin_transaction_type_id');
    }

    /**
     * Se for uma compra de moedas, liga-se aos detalhes do pagamento (C3).
     */
    public function purchase(): HasOne
    {
        return $this->hasOne(CoinPurchase::class, 'coin_transaction_id');
    }

    /**
     * O jogo que originou esta transação (G3).
     */
    public function game(): BelongsTo
    {
        return $this->belongsTo(Game::class, 'game_id');
    }

    /**
     * A partida (set de jogos) que originou esta transação (G3).
     */
    public function gameMatch(): BelongsTo
    {
        return $this->belongsTo(GameMatch::class, 'match_id');
    }
}
