<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;

class GameMatchResource extends JsonResource
{
    /**
     * G4/NF2: Transforma o modelo GameMatch num array JSON estruturado.
     * Garante que o Frontend recebe tipos de dados consistentes (Integers e Floats).
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            // Tipo de variante: '3' ou '9' cartas
            'type' => (string) $this->type,

            // Estado: 'Pending', 'Playing', 'Ended', 'Interrupted'
            'status' => $this->status,

            // G3: Valor da aposta individual (Stake)
            'stake' => (int) $this->stake,

            // Relacionamentos: Usamos UserResource para expor o coins_balance atualizado
            'player1' => new UserResource($this->whenLoaded('player1')),
            'player2' => new UserResource($this->whenLoaded('player2')),
            'winner' => new UserResource($this->whenLoaded('winner')),
            'loser' => new UserResource($this->whenLoaded('loser')),

            // G3: Marcas (Riscas) - O primeiro a chegar a 4 ganha a Match
            'player1_marks' => (int) ($this->player1_marks ?? 0),
            'player2_marks' => (int) ($this->player2_marks ?? 0),

            // Pontuação acumulada (Soma dos pontos das vazas capturadas)
            'player1_points' => (int) ($this->player1_points ?? 0),
            'player2_points' => (int) ($this->player2_points ?? 0),

            // G4: Datas formatadas para consistência no Frontend
            'began_at' => $this->began_at ? Carbon::parse($this->began_at)->format('Y-m-d H:i:s') : null,
            'ended_at' => $this->ended_at ? Carbon::parse($this->ended_at)->format('Y-m-d H:i:s') : null,
            'total_time' => $this->total_time ? (float) $this->total_time : 0,

            // Coleção de jogos individuais se estiverem carregados
            'games' => GameResource::collection($this->whenLoaded('games')),

            // NF7: Dados customizáveis (JSON)
            'custom' => $this->custom,
        ];
    }
}