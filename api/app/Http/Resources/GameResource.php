<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GameResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type, // '3' ou '9'
            'difficulty' => $this->type, // Alias para frontend compatibility
            'status' => $this->status,
            'player1' => new UserResource($this->player1), // Assume que tens relação no Model
            'player2' => new UserResource($this->player2),
            'winner' => new UserResource($this->winner),
            'player1_points' => $this->player1_points,
            'player2_points' => $this->player2_points,
            'began_at' => $this->began_at,
            'ended_at' => $this->ended_at,
            'created_at' => $this->created_at,
        ];
    }
}