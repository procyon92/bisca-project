<?php

namespace App\Http\Controllers\Api\Store;

use App\Http\Controllers\Controller;
use App\Http\Requests\Store\PurchaseCoinRequest;
use App\Services\PaymentGatewayService; // Importa o serviço
use App\Models\CoinTransaction;
use App\Models\CoinTransactionType;
use App\Models\CoinPurchase;
use App\Http\Resources\UserResource;
use Illuminate\Support\Facades\DB;

class PurchaseController extends Controller
{
    protected $paymentService;

    public function __construct(PaymentGatewayService $paymentService)
    {
        $this->paymentService = $paymentService;
    }

    public function store(PurchaseCoinRequest $request)
    {
        $validated = $request->validated();
        $user = $request->user();

        // C3: Delegação da lógica de pagamento ao serviço
        $payment = $this->paymentService->processDebit(
            $validated['type'],
            $validated['reference'],
            $validated['value']
        );

        if (!$payment['success']) {
            return response()->json([   
                'message' => $payment['message'],
                'errors' => $payment['errors'] ?? null
            ], $payment['status'] ?? 400);
        }

        // G2: Persistência atómica se o pagamento foi bem sucedido
        $updatedUser = DB::transaction(function () use ($user, $validated) {
            $coinsEarned = (int) ($validated['value'] * 10);
            $type = CoinTransactionType::where('name', 'Coin purchase')->first();

            $transaction = CoinTransaction::create([
                'user_id' => $user->id,
                'coin_transaction_type_id' => $type ? $type->id : 1,
                'transaction_datetime' => now(),
                'coins' => $coinsEarned,
            ]);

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
            'message' => 'Compra concluída!',
            'user' => new UserResource($updatedUser),
        ], 201);
    }
}
