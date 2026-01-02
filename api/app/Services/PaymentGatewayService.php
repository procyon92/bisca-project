<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Exception;

class PaymentGatewayService
{
    /**
     * URL base do serviço de pagamentos simulado fornecido para o projeto.
     */
    protected string $baseUrl = 'https://dad-payments-api.vercel.app/api';

    /**
     * C3: Efetua um pedido de débito (compra) ao Gateway Externo.
     * Esta comunicação é obrigatória para validar pagamentos reais (simulados).
     *
     * @param string $type MBWAY, IBAN, MB, VISA ou PAYPAL
     * @param string $reference A referência validada previamente no Request
     * @param int $value Valor em Euros (convertido depois em moedas na proporção 1:10)
     * @return array Resposta normalizada para o controlador
     */
    public function processDebit(string $type, string $reference, int $value): array
    {
        try {
            /**
             * NF8: Timeout de 10 segundos para evitar que a aplicação fique pendurada
             * caso o gateway esteja lento ou em baixo.
             */
            $response = Http::timeout(10)
                ->withOptions(['verify' => false]) // Apenas para contornar problemas de SSL em ambientes locais
                ->post("{$this->baseUrl}/debit", [
                    'type'      => $type,
                    'reference' => $reference,
                    'value'     => (int)$value,
                ]);

            // Se o gateway responder com 200/201 OK
            if ($response->successful()) {
                return [
                    'success' => true,
                    'data'    => $response->json(),
                ];
            }

            // Tratamento de erros de negócio (ex: Saldo insuficiente no cartão simulado)
            return [
                'success' => false,
                'status'  => $response->status(),
                'message' => $response->json()['message'] ?? 'O pagamento foi recusado pelo serviço externo.',
                'errors'  => $response->json()['errors'] ?? null
            ];

        } catch (Exception $e) {
            // NF5: Feedback amigável em caso de falha de conectividade
            return [
                'success' => false,
                'status'  => 500,
                'message' => 'Ocorreu uma falha na comunicação com o servidor de pagamentos. Tente novamente mais tarde.',
            ];
        }
    }

    /**
     * Efetua um pedido de crédito (Refund/Payout).
     * Embora não seja um requisito base, é uma boa prática para casos de cancelamento.
     */
    public function processCredit(string $type, string $reference, int $value): array
    {
        try {
            $response = Http::timeout(10)->post("{$this->baseUrl}/credit", [
                'type'      => $type,
                'reference' => $reference,
                'value'     => (int)$value,
            ]);

            return [
                'success' => $response->successful(),
                'status'  => $response->status(),
                'data'    => $response->json()
            ];
        } catch (Exception $e) {
            return ['success' => false, 'message' => 'Falha na conexão para crédito.'];
        }
    }
}
