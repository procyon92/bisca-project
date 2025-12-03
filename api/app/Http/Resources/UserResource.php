<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
   public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'type' => $this->type,
            'blocked' => (bool) $this->blocked,
            // Garante que não devolve erro se for null
            'nickname' => $this->nickname,
            'coins_balance' => $this->coins_balance,
            'photo_avatar_filename' => $this->photo_avatar_filename, // Pode ser null
        ];
    }
}