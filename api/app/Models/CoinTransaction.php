<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CoinTransaction extends Model
{
    use HasFactory;

    // Desativa os timestamps automáticos (created_at, updated_at) 
    // porque o enunciado pede 'transaction_datetime' específico
    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'coin_transaction_type_id',
        'transaction_datetime',
        'coins',
        'match_id',
        'game_id',
        'custom'
    ];

    // --- RELAÇÕES ---

    // 1. Relação com o Tipo (Para sabermos se é Bónus, Compra, Vitória...)
    public function transaction_type()
    {
        return $this->belongsTo(CoinTransactionType::class, 'coin_transaction_type_id');
    }

    // 2. Relação com o User (CRUCIAL PARA O ERRO 500)
    // Permite fazer $transaction->user->name
    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
