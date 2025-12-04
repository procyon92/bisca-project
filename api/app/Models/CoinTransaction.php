<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CoinTransaction extends Model
{
    use HasFactory;

    // A tabela não usa os timestamps padrão 'created_at'/'updated_at' se seguires o PDF à risca, 
    // mas sim 'transaction_datetime'. Se a tua BD tiver timestamps, ignora esta linha.
    public $timestamps = false; 

    protected $fillable = [
        'user_id',
        'coin_transaction_type_id',
        'transaction_datetime',
        'coins',
        'custom'
    ];
}