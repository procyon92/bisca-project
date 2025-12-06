<?php

namespace App\Services;

use App\Models\User;
use App\Models\CoinTransaction;
use App\Models\CoinTransactionType;

class GameTransactionService
{
    // CUSTO DE ENTRADA: 2 Moedas 
    private const ENTRY_FEE = 2;

    /**
     * 1. Cobrar Entrada (Spending Coins)
     * Retorna true se correu bem, false se não tiver saldo.
     */
    public static function deductEntryFee(User $user, $gameId)
    {
        if ($user->coins_balance < self::ENTRY_FEE) {
            return false;
        }

        // Buscar ou criar o tipo de transação "Débito"
        $type = CoinTransactionType::firstOrCreate(['name' => 'game_entry'], ['type' => 'D']);

        // Registar Transação
        CoinTransaction::create([
            'user_id' => $user->id,
            'coin_transaction_type_id' => $type->id,
            'transaction_datetime' => now(),
            'coins' => -self::ENTRY_FEE, // Valor negativo
            'game_id' => $gameId
        ]);

        // Atualizar Saldo
        $user->coins_balance -= self::ENTRY_FEE;
        $user->save();

        return true;
    }

    /**
     * 2. Pagar Vitória (Earning Coins)
     * Calcula o prémio baseando-se nos pontos
     */
    public static function creditWin(User $user, int $points, $gameId)
    {
        $reward = 0;

        // Regras de Pagamento:
        if ($points == 120) {
            $reward = 6; // Bandeira (120 pontos) 
        } elseif ($points >= 91) {
            $reward = 4; // Capote (91-119 pontos) 
        } elseif ($points >= 61) {
            $reward = 3; // Vitória simples (61-90 pontos) 
        }

        if ($reward > 0) {
            $type = CoinTransactionType::firstOrCreate(['name' => 'game_win'], ['type' => 'C']);

            CoinTransaction::create([
                'user_id' => $user->id,
                'coin_transaction_type_id' => $type->id,
                'transaction_datetime' => now(),
                'coins' => $reward,
                'game_id' => $gameId
            ]);

            $user->coins_balance += $reward;
            $user->save();
        }

        return $reward;
    }

    /**
     * 3. Tratar Empate (Refund)
     * Devolve 1 moeda a cada jogador[cite: 53].
     */
    public static function creditDraw(User $user, $gameId)
    {
        $refund = 1;
        $type = CoinTransactionType::firstOrCreate(['name' => 'game_draw'], ['type' => 'C']);

        CoinTransaction::create([
            'user_id' => $user->id,
            'coin_transaction_type_id' => $type->id,
            'transaction_datetime' => now(),
            'coins' => $refund,
            'game_id' => $gameId
        ]);

        $user->coins_balance += $refund;
        $user->save();

        return $refund;
    }
}
