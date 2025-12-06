<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CoinPurchase extends Model
{
    use HasFactory;

    // Esta tabela não costuma ter os timestamps padrão (created_at, updated_at)
    // Se a tua tiver, apaga a linha abaixo.
    public $timestamps = false;

    // Estes campos têm de bater certo com as colunas da tua Base de Dados
    protected $fillable = [
        'user_id',
        'coin_transaction_id', // A ligação à outra tabela
        'euros',               // Valor em dinheiro
        'payment_type',        // MBWAY, VISA, etc.
        'payment_reference',   // O nº de telemóvel ou cartão
        'purchase_datetime'    // Data da compra
    ];

    // Relação (Opcional, mas útil): Uma compra pertence a uma transação
    public function transaction()
    {
        return $this->belongsTo(CoinTransaction::class, 'coin_transaction_id');
    }
}
