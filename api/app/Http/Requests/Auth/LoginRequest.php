<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
{
    /**
     * Determina se o utilizador está autorizado a fazer este pedido.
     * O login é uma rota pública necessária para obter o token de acesso.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * G1/NF6: Regras de validação para as credenciais de acesso.
     * O sistema utiliza obrigatoriamente o email e a password.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // O email é obrigatório e deve seguir o formato padrão
            'email' => 'required|email|string',

            // A password é obrigatória para a verificação contra o hash na BD 
            'password' => 'required|string',
        ];
    }

    /**
     * NF5: Mensagens de erro personalizadas para melhorar a usabilidade.
     * Garante que o utilizador recebe feedback claro em Português de Portugal.
     */
    public function messages(): array
    {
        return [
            'email.required' => 'O endereço de email é obrigatório para iniciar sessão.',
            'email.email'    => 'Por favor, introduza um endereço de email válido.',
            'password.required' => 'A password é necessária para aceder à sua conta.',
        ];
    }
}
