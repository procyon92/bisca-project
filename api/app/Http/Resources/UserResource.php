<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class UserResource extends JsonResource
{
    /**
     * G1/NF2: Transforma o modelo User num array JSON.
     * Garante que campos sensíveis como 'password' sejam omitidos.
     */
    public function toArray(Request $request): array
    {
        return [
            // Identificador único (BIGINT)
            'id' => $this->id,

            // Dados básicos do utilizador
            'name' => $this->name,
            'email' => $this->email,
            'nickname' => $this->nickname,

            // Tipo: 'A' (Admin) ou 'P' (Player)
            'type' => $this->type,

            // Estado de bloqueio e saldo de moedas
            'blocked' => (bool) $this->blocked,
            'coins_balance' => (int) $this->coins_balance,

            /**
             * Transformação do Avatar (G1):
             * Se existir ficheiro, retorna URL pública.
             * Caso contrário, gera um avatar dinâmico com o nickname.
             */
            'photo_url' => $this->photo_avatar_filename
                ? asset('storage/photos_avatars/' . $this->photo_avatar_filename)
                : "https://ui-avatars.com/api/?name=" . urlencode($this->nickname) . "&background=random",

            // Timestamps formatados
            'created_at' => $this->created_at ? $this->created_at->format('Y-m-d H:i:s') : null,
            'deleted_at' => $this->deleted_at ? $this->deleted_at->format('Y-m-d H:i:s') : null,

            // Campo JSON para dados personalizados
            'custom' => $this->custom,
        ];
    }
}
