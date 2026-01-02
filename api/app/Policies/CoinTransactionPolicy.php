<?php

namespace App\Policies;

use App\Models\CoinTransaction;
use App\Models\User;

class CoinTransactionPolicy
{
    /**
     * G2: Determina se o utilizador pode visualizar a lista de transações.
     * Permite o acesso ao método index, onde a filtragem por user_id é aplicada.
     */
    public function viewAny(User $user): bool
    {
        // Jogadores e Admins podem aceder ao endpoint de listagem.
        return true;
    }

    /**
     * G2/G5: Determina se o utilizador pode ver os detalhes de uma transação específica.
     * Regra: O próprio proprietário ou qualquer Administrador (auditoria).
     */
    public function view(User $user, CoinTransaction $coinTransaction): bool
    {
        return $user->id === $coinTransaction->user_id || $user->type === 'A';
    }

    /**
     * G5: Determina quem pode visualizar o histórico global de moedas da plataforma.
     * Regra: Exclusivo para Administradores.
     */
    public function viewGlobalHistory(User $user): bool
    {
        return $user->type === 'A';
    }

    /**
     * G2: Bloqueio de Criação Direta.
     * Ninguém pode criar transações arbitrariamente via API.
     * Estas devem ser geradas apenas por serviços internos (Compra, Bónus, Jogo).
     */
    public function create(User $user): bool
    {
        return false;
    }

    /**
     * G2/NF7: Imutabilidade dos registos financeiros.
     * Uma vez registada, uma transação de moedas nunca pode ser alterada ou apagada.
     * Nem mesmo por um Administrador, para garantir a auditabilidade total.
     */
    public function update(User $user, CoinTransaction $coinTransaction): bool
    {
        return false;
    }

    public function delete(User $user, CoinTransaction $coinTransaction): bool
    {
        return false;
    }
}
