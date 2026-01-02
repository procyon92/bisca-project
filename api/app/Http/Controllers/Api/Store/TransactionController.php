<?php

namespace App\Http\Controllers\Api\Store;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\CoinTransaction;
use App\Http\Resources\TransactionResource;

class TransactionController extends Controller
{
    /**
     * G2: Histórico de transações do Jogador.
     * Lista apenas os movimentos (ganhos em jogos, compras, taxas de entrada).
     */
    public function index(Request $request)
    {
        $limit = $request->query('limit', 10);  

        $transactions = CoinTransaction::where('user_id', $request->user()->id)
            ->with(['transaction_type']) // Carrega o tipo (Purchase, Game Win, etc)
            ->orderBy('transaction_datetime', 'desc')
            ->paginate($limit);

        return TransactionResource::collection($transactions);
    }

    /**
     * G5: Auditoria Global (Apenas Administradores).
     * Permite visualizar todos os movimentos de todos os utilizadores.
     */
    public function indexAdmin(Request $request)
    {
        // NF7: Garantir que apenas admins acedem
        if ($request->user()->type !== 'A') {
            return response()->json(['message' => 'Acesso negado.'], 403);
        }

        $query = CoinTransaction::with(['user', 'transaction_type'])
            ->orderBy('transaction_datetime', 'desc');

        // Opcional: Filtro por utilizador se passar ID na query string
        if ($request->has('user_id')) {
            $query->where('user_id', $request->query('user_id'));
        }

        return TransactionResource::collection($query->paginate(30));
    }
}
