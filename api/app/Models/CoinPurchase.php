<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CoinPurchase extends Model
{
    use HasFactory;

    /**
     * Tabela associada ao modelo.
     */
    protected $table = 'coin_purchases';

    /**
     * Desativamos os timestamps padrão (created_at/updated_at).
     * A tabela utiliza 'purchase_datetime' conforme o esquema oficial.
     */
    public $timestamps = false;

    /**
     * Atributos preenchíveis em massa.
     * Inclui campos obrigatórios para auditoria administrativa (G5).
     */
    protected $fillable = [
        'user_id',
        'coin_transaction_id',
        'euros',             // Valor em euros (decimal 8,2)
        'payment_type',      // MBWAY, PAYPAL, IBAN, MB, VISA
        'payment_reference', // Referência validada pelo gateway
        'purchase_datetime', // Data e hora da compra
        'custom',            // JSON para dados extra
    ];

    /**
     * Conversão de tipos (Casts).
     * Garante que os valores financeiros e datas sejam tratados corretamente.
     */
    protected function casts(): array
    {
        return [
            'euros' => 'float',
            'purchase_datetime' => 'datetime',
            'custom' => 'array',
        ];
    }

    // --- RELACIONAMENTOS ---

    /**
     * O comprador (Utilizador).
     * Referencia a conta do jogador, mesmo que esta tenha sido removida (soft-delete).
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id')->withTrashed();
    }

    /**
     * A transação de moedas gerada por esta compra.
     * Relação fundamental para o histórico de moedas (G2).
     */
    public function coinTransaction(): BelongsTo
    {
        return $this->belongsTo(CoinTransaction::class, 'coin_transaction_id');
    }
}
