<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;

class GameResource extends JsonResource
{
    /**
     * G4/NF2: Transforma o modelo Game num array JSON formatado.
     * Garante a consistência dos dados para o frontend em Vue.js.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            // Tipo de jogo: '3' para Bisca de 3 ou '9' para Bisca de 9
            'type' => (string) $this->type,

            // Estado do jogo: 'Pending', 'Playing', 'Ended', 'Interrupted'
            'status' => $this->status,

            // Relacionamentos protegidos via UserResource (NF7)
            'player1' => new UserResource($this->whenLoaded('player1')),
            'player2' => new UserResource($this->whenLoaded('player2')),
            'winner' => new UserResource($this->whenLoaded('winner')),
            'loser' => new UserResource($this->whenLoaded('loser')),

            // Pontuação total (Soma deve ser sempre 120)
            'player1_points' => (int) $this->player1_points,
            'player2_points' => (int) $this->player2_points,
            'is_draw' => (bool) $this->is_draw,

            // Metadados temporais e duração total em segundos
            'began_at' => $this->began_at ? Carbon::parse($this->began_at)->format('Y-m-d H:i:s') : null,
            'ended_at' => $this->ended_at ? Carbon::parse($this->ended_at)->format('Y-m-d H:i:s') : null,
            'total_time' => $this->total_time ? (float) $this->total_time : $this->calculateCurrentDuration(),

            // Identificador da partida caso o jogo não seja standalone
            'match_id' => $this->match_id,

            // Campo para informações adicionais personalizadas
            'custom' => $this->custom,
        ];
    }

    /**
     * Calcula a duração em tempo real para jogos em progresso (NF5).
     */
    private function calculateCurrentDuration()
    {
        if ($this->began_at && !$this->ended_at) {
            return Carbon::parse($this->began_at)->diffInSeconds(now());
        }
        return 0;
    }
}
