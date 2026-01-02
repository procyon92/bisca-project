<?php

namespace App\Http\Requests\Store;

use Illuminate\Foundation\Http\FormRequest;

class PurchaseCoinRequest extends FormRequest
{
    public function authorize(): bool
    {
        // G5: Admins não podem realizar compras
        return $this->user() && $this->user()->type === 'P';
    }

    public function rules(): array
    {
        return [
            'type' => 'required|string|in:MBWAY,PAYPAL,IBAN,MB,VISA',

            // C3: Valor positivo inteiro entre 1 e 99
            'value' => [
                'required',
                'integer',
                'min:1',
                'max:99',
                function ($attribute, $value, $fail) {
                    $type = $this->input('type');
                    // Regras de simulação de limite de saldo por método
                    $limits = [
                        'MBWAY' => 5,
                        'PAYPAL' => 10,
                        'MB' => 20,
                        'VISA' => 30,
                        'IBAN' => 50
                    ];

                    if (isset($limits[$type]) && $value > $limits[$type]) {
                        $fail("O simulador de gateway rejeita pagamentos $type acima de {$limits[$type]}€ (simulação de falta de saldo).");
                    }
                }
            ],

            'reference' => [
                'required',
                'string',
                function ($attribute, $value, $fail) {
                    $type = $this->input('type');

                    switch ($type) {
                        case 'MBWAY':
                            // Base: 9 dígitos a começar por 9
                            if (!preg_match('/^9\d{8}$/', $value)) {
                                $fail('A referência MBWAY deve ter 9 dígitos e começar por 9.');
                            }
                            // Simulação: Rejeita se começar por 90
                            if (str_starts_with($value, '90')) {
                                $fail('O simulador trata números começados por "90" como inexistentes.');
                            }
                            break;

                        case 'PAYPAL':
                            if (!filter_var($value, FILTER_VALIDATE_EMAIL)) {
                                $fail('A referência PAYPAL deve ser um email válido.');
                            }
                            // Simulação: Rejeita se começar por "xx"
                            if (str_starts_with(strtolower($value), 'xx')) {
                                $fail('O simulador trata emails começados por "xx" como inexistentes.');
                            }
                            break;

                        case 'IBAN':
                            // Base: 2 letras e 23 dígitos
                            if (!preg_match('/^[A-Z]{2}\d{23}$/', $value)) {
                                $fail('A referência IBAN deve ter 2 letras seguidas de 23 dígitos.');
                            }
                            // Simulação: Rejeita se começar por "XX"
                            if (str_starts_with(strtoupper($value), 'XX')) {
                                $fail('O simulador trata IBANs começados por "XX" como inexistentes.');
                            }
                            break;

                        case 'MB':
                            // Base: 5 dígitos, hífen, 9 dígitos
                            if (!preg_match('/^\d{5}-\d{9}$/', $value)) {
                                $fail('A referência MB deve estar no formato 00000-000000000.');
                            }
                            // Simulação: Rejeita se entidade começar por 9
                            if (str_starts_with($value, '9')) {
                                $fail('O simulador trata entidades começadas por "9" como inexistentes.');
                            }
                            break;

                        case 'VISA':
                            // Base: 16 dígitos a começar por 4
                            if (!preg_match('/^4\d{15}$/', $value)) {
                                $fail('A referência VISA deve ter 16 dígitos e começar por 4.');
                            }
                            // Simulação: Rejeita se começar por 40
                            if (str_starts_with($value, '40')) {
                                $fail('O simulador trata cartões começados por "40" como inexistentes.');
                            }
                            break;
                    }
                },
            ],
        ];
    }

   public function messages(): array
{
    return [
        // Validações de Tipo e Valor Base
        'type.required'    => 'É obrigatório selecionar um método de pagamento.',
        'type.in'          => 'O método de pagamento selecionado não é suportado.',
        'value.required'   => 'Deves indicar o valor que pretendes comprar.',
        'value.integer'    => 'O valor deve ser um número inteiro (incrementos de 1€).',
        'value.min'        => 'A compra mínima permitida é de 1€.',
        'value.max'        => 'O limite máximo por transação é de 99€.',

        // Validação da Referência (Campo genérico)
        'reference.required' => 'A referência de pagamento é obrigatória.',
        'reference.string'   => 'A referência deve ser um texto válido.',
    ];
}
}
