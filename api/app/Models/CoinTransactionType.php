<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes; // <--- Importante para o enunciado

class CoinTransactionType extends Model
{
    use HasFactory, SoftDeletes;

    // A tabela do projeto geralmente não usa timestamps padrão (created_at, updated_at)
    // Se a tua tiver, remove esta linha.
    public $timestamps = false;

    protected $fillable = [
        'name', // ex: 'bonus', 'purchase', 'game_win'
        'type', // 'C' (Crédito/Soma) ou 'D' (Débito/Subtrai)
        'custom'
    ];
}
