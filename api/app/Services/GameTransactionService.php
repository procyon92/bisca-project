<?php

namespace App\Services;

use App\Models\User;
use App\Models\CoinTransaction;
use App\Models\CoinTransactionType;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use Exception;

class GameTransactionService
{
    /**
     * G2: Processa uma transação de moedas.
     * Compatível com os tipos: 'Bonus', 'Coin purchase', 'Game fee', 'Match stake', 'Game payout', 'Match payout'.
     */
    public function process(User $user, string $typeName, int $amount, ?int $gameId = null, ?int $matchId = null, ?array $customData = null): CoinTransaction
    {
        // SEGURANÇA: Trabalhamos sempre com valor absoluto.
        // O tipo da transação (C ou D) é que define se soma ou subtrai.
        $absAmount = abs($amount);

        return DB::transaction(function () use ($user, $typeName, $absAmount, $gameId, $matchId, $customData) {

            // 1. Procurar o tipo exato na BD
            $type = CoinTransactionType::where('name', $typeName)->first();

            if (!$type) {
                throw new Exception("Tipo de transação '{$typeName}' não encontrado no Seeder.");
            }

            // 2. Lock para evitar Race Conditions (Atomicidade)
            $userRefresh = User::where('id', $user->id)->lockForUpdate()->first();

            if ($userRefresh->type === 'A') {
                throw new Exception("Administradores não podem realizar transações de jogo.");
            }

            // 3. Verifica se é Débito (D) ou Crédito (C)
            $isDebit = ($type->type === 'D');

            if ($isDebit) {
                if ($userRefresh->coins_balance < $absAmount) {
                    throw new Exception("Saldo insuficiente.");
                }
                $userRefresh->coins_balance -= $absAmount;
            } else {
                $userRefresh->coins_balance += $absAmount;
            }

            $userRefresh->save();

            // 4. Cria o registo histórico
            return CoinTransaction::create([
                'user_id' => $user->id,
                'coin_transaction_type_id' => $type->id,
                'transaction_datetime' => Carbon::now(),
                // No histórico: negativo se for débito, positivo se for crédito
                'coins' => $isDebit ? -$absAmount : $absAmount,
                'game_id' => $gameId,
                'match_id' => $matchId,
                'custom' => $customData
            ]);
        });
    }

    /**
     * G1: Bónus de boas-vindas.
     * Usa o tipo: 'Bonus' (ID 1)
     */
    public function awardWelcomeBonus(User $user): void
    {
        $this->process($user, 'Bonus', 10, null, null, ['desc' => 'Welcome Bonus']);
    }

    /**
     * G2: Reembolso de 1 moeda em caso de empate.
     * MUDANÇA: Usa 'Bonus' porque 'Refund' não existe no teu Seeder.
     */
    public function refundDraw(User $user, int $gameId): void
    {
        // Reutilizamos o tipo 'Bonus' (ID 1) que é Crédito
        $this->process($user, 'Bonus', 1, $gameId, null, ['desc' => 'Draw Refund']);
    }

    /**
     * G2/G3: Pagamento ao vencedor de um Match.
     * Usa o tipo: 'Match payout' (ID 6)
     */
    public function awardMatchWinner(User $user, int $totalStake, int $matchId): void
    {
        $prize = ($totalStake * 2) - 1;

        if ($prize > 0) {
            $this->process($user, 'Match payout', $prize, null, $matchId);
        }
    }

    /**
     * G3: Cobrança de Stake ao entrar numa Match.
     * Usa o tipo: 'Match stake' (ID 4)
     */
    public function collectMatchStake(User $user, int $stakeAmount, int $matchId): void
    {
        $this->process($user, 'Match stake', $stakeAmount, null, $matchId);
    }
}
