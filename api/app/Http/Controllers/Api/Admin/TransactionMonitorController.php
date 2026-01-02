<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\CoinTransaction;
use App\Http\Resources\TransactionResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class TransactionMonitorController extends Controller
{
    /**
     * G2/G5: Visualização global de todas as transações da plataforma.
     * Implementa acesso estritamente "Read-Only" para administradores.
     * Route: GET /api/admin/transactions
     */
    public function index(Request $request)
    {
        // G5/NF7: Verifica se o utilizador é administrador (tipo 'A')
        if ($request->user()->type !== 'A') {
            return response()->json(['message' => 'Acesso negado. Funcionalidade exclusiva para administradores.'], 403);
        }

        $query = CoinTransaction::with(['user', 'transaction_type', 'game', 'gameMatch']);

        // Filtro por Utilizador (Nickname ou ID)
        if ($request->filled('user')) {
            $searchTerm = $request->query('user');
            $query->whereHas('user', function ($q) use ($searchTerm) {
                $q->where('nickname', 'like', "%{$searchTerm}%")
                  ->orWhere('id', $searchTerm);
            });
        }

        // Filtro por Tipo de Transação (ex: 'bonus', 'purchase', 'game_payout')
        if ($request->filled('type')) {
            $query->whereHas('transaction_type', function ($q) use ($request) {
                $q->where('name', $request->query('type'));
            });
        }

        // Filtro por Data específica
        if ($request->filled('date')) {
            $query->whereDate('transaction_datetime', $request->query('date'));
        }

        // Ordenação cronológica (mais recentes primeiro) para facilitar a auditoria
        $transactions = $query->orderBy('transaction_datetime', 'desc')
                              ->paginate(30);

        return TransactionResource::collection($transactions);
    }

    /**
     * G2/G5: Detalhes de uma transação específica.
     * Inclui dados da compra externa e referências de pagamento se aplicável.
     */
    public function show(CoinTransaction $transaction)
    {
        // NF7: Garantir que apenas admins acedem a detalhes globais
        if (Gate::denies('view-global-history')) {
            return response()->json(['message' => 'Ação não autorizada.'], 403);
        }

        $transaction->load(['user', 'transaction_type', 'purchase', 'game', 'gameMatch']);

        return new TransactionResource($transaction);
    }

    /**
     * Bloqueio de Edição (G2/G5): As transações não podem ser criadas,
     * modificadas ou apagadas manualmente por administradores.
     */
    public function store() { return response()->json(['message' => 'Acesso de leitura exclusiva (Read-only).'], 405); }
    public function update() { return response()->json(['message' => 'As transações são imutáveis.'], 405); }
    public function destroy() { return response()->json(['message' => 'Não é permitido apagar registos financeiros.'], 405); }
}
