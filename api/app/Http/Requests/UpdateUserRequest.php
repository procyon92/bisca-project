<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    /**
     * Determina se o utilizador está autorizado a fazer este pedido.
     */
    public function authorize(): bool
    {
        // Podes por a lógica de permissão aqui ou no controller.
        // Para já deixamos 'true' e verificamos permissões no controller
        // ou usamos Policies (mais avançado).
        return true;
    }

    /**
     * As regras de validação.
     */
    public function rules(): array
    {
        // Vamos buscar o ID do utilizador que está a ser atualizado a partir da rota
        // Exemplo: na rota /api/users/5, o ID é 5.
        $user = $this->route('user');
        $userId = $user ? $user->id : null;

        return [
            'name' => 'required|string|max:255',
            // Regra especial: O email tem de ser único, MAS ignoramos o ID deste utilizador
            'email' => [
                'required',
                'email',
                Rule::unique('users')->ignore($userId)
            ],
            // A mesma coisa para o nickname
            'nickname' => [
                'required',
                'string',
                'max:20',
                Rule::unique('users')->ignore($userId)
            ],
            // Password opcional
            'password' => 'nullable|string|min:3',
            // Foto opcional
            'photo' => 'nullable|image|max:4096',
        ];

        return [
            // ... outras regras ...
            'photo' => 'nullable|image|max:4096',
            'delete_photo' => 'nullable|boolean', // <--- ADICIONA ISTO
        ];
    }
}
