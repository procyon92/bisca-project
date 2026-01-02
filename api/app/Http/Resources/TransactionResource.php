<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;

class TransactionResource extends JsonResource
{
    /**
     * G2/NF2: Transforma o modelo CoinTransaction num array JSON formatado.
     * Garante a visibilidade de bónus, compras e gastos em jogos.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            // Relacionamento com o utilizador (G5: Essencial para auditoria administrativa)
            'user' => new UserResource($this->whenLoaded('user')),

            // G2: Tipo de Transação detalhado (ex: "Bonus", "Coin purchase", "Game fee")
            'type' => $this->transaction_type ? $this->transaction_type->name : 'desconhecido',

            // C = Crédito (Ganho), D = Débito (Gasto)
            'type_label' => $this->transaction_type ? $this->transaction_type->type : null,

            // G2: Valor absoluto das moedas. O sinal deve ser interpretado pelo type_label
            'coins' => (int) $this->coins,

            // Data e hora exata do movimento
            'datetime' => $this->transaction_datetime
                ? Carbon::parse($this->transaction_datetime)->format('Y-m-d H:i:s')
                : null,

            // G2/C3: Detalhes específicos de compras externas em Euros
            'purchase_details' => $this->when($this->purchase, function() {
                return [
                    'euros' => (float) $this->purchase->euros,
                    'payment_type' => $this->purchase->payment_type,
                    'payment_reference' => $this->purchase->payment_reference,
                ];
            }),

            // Referência cruzada com a atividade no jogo
            'game_id' => $this->game_id,
            'match_id' => $this->match_id,

            // Campo para dados adicionais ou justificações
            'custom' => $this->custom,
        ];
    }
}
