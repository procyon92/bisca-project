<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    /**
     * G1/G5: Determina se o utilizador pode visualizar os detalhes de um perfil.
     * Regra: O próprio utilizador ou qualquer Administrador.
     */
    public function view(User $authenticatedUser, User $targetUser): bool
    {
        return $authenticatedUser->id === $targetUser->id || $authenticatedUser->type === 'A';
    }

    /**
     * G1/G5: Determina se o utilizador pode atualizar um perfil.
     * Regra: Jogadores editam o seu próprio perfil; Administradores podem editar qualquer conta.
     */
    public function update(User $authenticatedUser, User $targetUser): bool
    {
        return $authenticatedUser->id === $targetUser->id || $authenticatedUser->type === 'A';
    }

    /**
     * G1/G5: Determina se o utilizador pode apagar uma conta.
     * Regra Especial: Um administrador não pode apagar a sua própria conta (Segurança).
     */
    public function delete(User $authenticatedUser, User $targetUser): bool
    {
        // Bloqueio de auto-eliminação para Administradores para evitar a falta de admins no sistema
        if ($authenticatedUser->id === $targetUser->id && $authenticatedUser->type === 'A') {
            return false;
        }

        return $authenticatedUser->id === $targetUser->id || $authenticatedUser->type === 'A';
    }

    /**
     * G5: Determina se o utilizador pode bloquear/desbloquear outras contas.
     * Regra: Exclusivo para Administradores.
     */
    public function block(User $authenticatedUser): bool
    {
        return $authenticatedUser->type === 'A';
    }

    /**
     * G5: Determina se pode visualizar dados sensíveis de transações globais.
     */
    public function viewAny(User $authenticatedUser): bool
    {
        return $authenticatedUser->type === 'A';
    }
}
