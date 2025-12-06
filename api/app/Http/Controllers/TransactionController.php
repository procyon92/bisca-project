<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\DB;
use App\Models\CoinTransaction;
use App\Models\CoinTransactionType;
use App\Models\CoinPurchase;
use App\Http\Resources\UserResource;

class TransactionController extends Controller
{
    /**
     * Lista o histórico do próprio utilizador (Player).
     */
    public function index(Request $request)
    {
        $transactions = CoinTransaction::where('user_id', $request->user()->id)
            ->with('transaction_type')
            ->orderBy('transaction_datetime', 'desc')
            ->get();

        return response()->json($transactions);
    }

    /**
     * ADMIN: Histórico Global (Apenas Leitura).
     * Regra: Apenas Admins podem ver isto.
     */
    public function indexAdmin(Request $request)
    {
        // SEGURANÇA: Bloqueia se não for Admin ('A')
        if ($request->user()->type !== 'A') {
            return response()->json(['message' => 'Acesso reservado a administradores.'], 403);
        }

        // Leitura apenas (Read-Only)
        $transactions = CoinTransaction::with(['user', 'transaction_type'])
            ->orderBy('transaction_datetime', 'desc')
            ->limit(200) // Limite para performance
            ->get();

        return response()->json($transactions);
    }

    /**
     * Realiza a compra de moedas.
     * Regra: Administradores NÃO podem criar transações (comprar moedas).
     */
    public function store(Request $request)
    {
        // SEGURANÇA: Bloqueia Admins de comprarem moedas
        // "Administrators cannot play games or hold coins." 
        if ($request->user()->type === 'A') {
            return response()->json(['message' => 'Administradores não podem comprar moedas.'], 403);
        }

        // 1. Validação
        $validated = $request->validate([
            'type' => 'required|in:MBWAY,IBAN,MB,VISA,PAYPAL',
            'reference' => 'required|string',
            'value' => 'required|integer|min:1|max:99',
        ]);

        // 2. Pagamento (Com SSL fix)
        $paymentPayload = [
            'type' => $validated['type'],
            'reference' => $validated['reference'],
            'value' => $validated['value'],
        ];

        $response = Http::withOptions(['verify' => false])
            ->post('https://dad-payments-api.vercel.app/api/debit', $paymentPayload);

        if (!$response->successful()) {
            $errorMessage = $response->json()['message'] ?? 'Erro ao processar pagamento.';
            if ($response->status() === 422 && isset($response->json()['errors'])) {
                return response()->json([
                    'message' => 'Dados de pagamento inválidos.',
                    'errors' => $response->json()['errors']
                ], 422);
            }
            return response()->json(['message' => $errorMessage], 400);
        }

        // 3. Gravar na BD
        $user = DB::transaction(function () use ($request, $validated) {
            $user = $request->user();
            $coinsEarned = $validated['value'] * 10;

            $type = CoinTransactionType::firstOrCreate(
                ['name' => 'purchase'],
                ['type' => 'C']
            );

            // Criar Transação
            $transaction = CoinTransaction::create([
                'user_id' => $user->id,
                'coin_transaction_type_id' => $type->id,
                'transaction_datetime' => now(),
                'coins' => $coinsEarned,
            ]);

            // Criar Compra
            CoinPurchase::create([
                'user_id' => $user->id,
                'coin_transaction_id' => $transaction->id,
                'euros' => $validated['value'],
                'payment_type' => $validated['type'],
                'payment_reference' => $validated['reference'],
                'purchase_datetime' => now(),
            ]);

            $user->coins_balance += $coinsEarned;
            $user->save();

            return $user;
        });

        return response()->json([
            'message' => 'Compra realizada com sucesso!',
            'user' => new UserResource($user)
        ], 201);
    }

    // NOTA: Os métodos update() e destroy() NÃO são implementados.
    // Isso garante fisicamente que é impossível alterar ou apagar transações via API.
}
