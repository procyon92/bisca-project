<?php

namespace App\Http\Requests\User;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    /**
     * Determina se o utilizador está autorizado a fazer este pedido.
     */
    public function authorize(): bool
    {
        // A autorização lógica (se é o próprio ou Admin) é validada na Policy/Controller.
        return true;
    }

    /**
     * G1/NF6: Regras de validação para atualização do perfil.
     * Permite a alteração de dados sensíveis mantendo a integridade da BD.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        // Obtemos o modelo User da rota para ignorar o registo atual nas validações de unicidade
        $routeParam = $this->route('user');
        $userId = is_object($routeParam) ? $routeParam->id : $routeParam;
        $isPlayer = is_object($routeParam) ? ($routeParam->type === 'P') : false;

        return [
            // Nome real do utilizador
            'name' => 'required|string|max:255',

            // Email deve ser único, exceto para o próprio utilizador que está a atualizar
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users')->ignore($userId),
            ],

            // Nickname (máx 20 chars) deve ser único, ignorando o registo atual
            'nickname' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('users')->ignore($userId),
            ],

            // Password é opcional na edição; se preenchida, segue a regra G1 (mínimo 3)
            'password' => 'nullable|string|min:3|confirmed',

            // Avatar: suporte para upload de novos ficheiros ou manutenção do atual
            'photo_file' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:4096',

            // Flag lógica para remoção de foto sem necessidade de upload de nova
            'delete_photo' => 'nullable|boolean',
        ];
    }

    /**
     * NF5: Mensagens de erro em Português de Portugal.
     */
    public function messages(): array
    {
        return [
            'email.unique' => 'Este endereço de email já está registado noutra conta.',
            'nickname.unique' => 'Este nickname já está a ser utilizado por outro jogador.',
            'password.min' => 'A nova password deve ter, pelo menos, 3 caracteres.',
            'password.confirmed' => 'A confirmação da nova password não coincide.',
            'photo_file.max' => 'A fotografia de perfil não pode ter um tamanho superior a 4MB.',
            'photo_file.image' => 'O ficheiro selecionado deve ser uma imagem válida.',
        ];
    }
}
