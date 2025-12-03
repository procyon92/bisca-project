<?php

namespace App\Models;

use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\SoftDeletes; // <--- 1. Importar isto

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    // Importante: Adicionar o Trait HasApiTokens aqui
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes; // <--- 2. Adicionar aqui

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        // Campos adicionais para o projeto Bisca
        'nickname',
        'type', // 'P' (Player) ou 'A' (Admin)
        'blocked',
        'photo_avatar_filename',
        'coins_balance'
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'blocked' => 'boolean', // Garante que o campo 'blocked' é tratado como booleano
        ];
    }
}
