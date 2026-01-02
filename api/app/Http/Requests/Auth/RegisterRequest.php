<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    /**
     * Determina se o utilizador está autorizado a fazer este pedido.
     * O registo é uma operação pública aberta a qualquer visitante.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * G1/NF6: Regras de validação para o registo de novos utilizadores.
     * Implementa os requisitos de unicidade, formato e segurança.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // Nome real do utilizador conforme fornecido
            'name' => 'required|string|max:255',

            // O email deve ser único e seguir o formato padrão
            'email' => 'required|string|email|max:255|unique:users,email',

            // O nickname deve ser único e ter no máximo 20 caracteres
            'nickname' => 'required|string|max:20|unique:users,nickname',

            // A password deve ter no mínimo 3 caracteres
            'password' => 'required|string|min:3|confirmed',

            // A foto ou avatar é opcional e validada por tipo e tamanho 
            'photo_file' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:4096',
        ];
    }

    /**
     * NF5: Mensagens de erro personalizadas em Português de Portugal.
     * Melhora a clareza das interações e reduz o esforço do utilizador.
     */
    public function messages(): array
    {
        return [
            'name.required' => 'O nome é obrigatório.',
            'email.required' => 'O endereço de email é obrigatório.',
            'email.unique' => 'Este endereço de email já se encontra registado na plataforma.',
            'nickname.required' => 'O nickname é obrigatório para o ranking e jogos.',
            'nickname.unique' => 'Este nickname já está em uso por outro jogador.',
            'nickname.max' => 'O nickname não pode ter mais de 20 caracteres.',
            'password.required' => 'A password é obrigatória.',
            'password.min' => 'A password deve ter pelo menos 3 caracteres conforme as regras.',
            'password.confirmed' => 'A confirmação da password não coincide.',
            'photo_file.image' => 'O ficheiro selecionado deve ser uma imagem válida.',
            'photo_file.max' => 'A imagem não pode ultrapassar os 4MB.',
        ];
    }
}
