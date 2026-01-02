<?php

namespace App\Http\Controllers\Api\Game;

use App\Http\Controllers\Controller;
use App\Models\GameMatch;
use App\Models\Game;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Http\Resources\GameMatchResource;
use Carbon\Carbon;
use App\Services\GameTransactionService;

class GameMatchController extends Controller
{
    protected $transactionService;

    public function __construct(GameTransactionService $transactionService)
    {
        $this->transactionService = $transactionService;
    }

    /**
     * G4: HISTÓRICO DE PARTIDAS
     */
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $matches = GameMatch::where(function ($query) use ($userId) {
                $query->where('player1_user_id', $userId)
                      ->orWhere('player2_user_id', $userId);
            })
            ->whereIn('status', ['Ended', 'Interrupted'])
            ->with(['player1', 'player2', 'winner', 'games'])
            ->orderBy('ended_at', 'desc')
            ->paginate(10);

        return GameMatchResource::collection($matches);
    }

    /**
     * G3: CRIAÇÃO DA PARTIDA (Via HTTP/Lobby)
     * Utiliza o método centralizado createMatch para evitar duplicação de lógica.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'type'  => 'required|in:3,9',
            'stake' => 'required|integer|min:3|max:100',
        ]);

        return DB::transaction(function () use ($request, $validated) {
            // Prepara os dados para o método interno
            $data = [
                'player1_id' => $request->user()->id,
                'player2_id' => null, // Na criação via store, ainda não há P2
                'type'       => $validated['type'],
                'stake'      => $validated['stake']
            ];

            // Chama o método interno que já lida com pagamentos e criação
            $match = $this->createMatch($data);

            return new GameMatchResource($match->load('player1'));
        });
    }

    /**
     * G3: ATUALIZAÇÃO E PROGRESSO (Admin ou Fallback)
     */
    public function update(Request $request, GameMatch $gameMatch)
    {
        $validated = $request->validate([
            'status'          => 'nullable|in:Pending,Playing,Ended,Interrupted',
            'player2_user_id' => 'nullable|exists:users,id',
            'winner_user_id'  => 'nullable|exists:users,id',
            'player1_marks'   => 'nullable|integer|max:4',
            'player2_marks'   => 'nullable|integer|max:4',
        ]);

        return DB::transaction(function () use ($validated, $gameMatch) {

            // 1. Entrada do Player 2 (Fallback HTTP)
            if (isset($validated['player2_user_id']) && !$gameMatch->player2_user_id) {
                $player2 = User::findOrFail($validated['player2_user_id']);
                $this->joinMatch($gameMatch, $player2);
            }

            // 2. Atualização de Estado e Vencedor
            $winnerId = $validated['winner_user_id'] ?? null;
            $newStatus = $validated['status'] ?? $gameMatch->status;

            if ($winnerId && $gameMatch->status !== 'Ended' && $newStatus === 'Ended') {
                $this->processMatchEnd($gameMatch, $winnerId);
            }

            // 3. Atualização Manual de Marcas
            if (isset($validated['player1_marks'])) $gameMatch->player1_marks = $validated['player1_marks'];
            if (isset($validated['player2_marks'])) $gameMatch->player2_marks = $validated['player2_marks'];

            $gameMatch->status = $newStatus;
            $gameMatch->save();

            return new GameMatchResource($gameMatch->load(['player1', 'player2', 'winner', 'games']));
        });
    }

    // --- MÉTODOS AUXILIARES E LÓGICA DE NEGÓCIO ---

    /**
     * Atualiza as marcas da Match com base no resultado de uma ronda (Game).
     * Invocado pelo GameController::completeGame.
     */
    public function updateMatchProgress(Game $game, array $roundResults)
    {
        $match = GameMatch::findOrFail($game->match_id);

        $p1Points = $roundResults['player1_points'];
        $p2Points = $roundResults['player2_points'];

        // 1. Calcular Marcas (Regras: 120->4, 91->2, 61->1)
        if ($p1Points > $p2Points) {
            $marks = ($p1Points == 120) ? 4 : (($p1Points >= 91) ? 2 : 1);
            $match->player1_marks += $marks;
        } elseif ($p2Points > $p1Points) {
            $marks = ($p2Points == 120) ? 4 : (($p2Points >= 91) ? 2 : 1);
            $match->player2_marks += $marks;
        }
        // Se for empate (60-60), ninguém ganha marcas.

        // 2. Verificar Vitória da Match (4 Marcas)
        $matchWinnerId = null;
        if ($match->player1_marks >= 4) {
            $matchWinnerId = $match->player1_user_id;
        } elseif ($match->player2_marks >= 4) {
            $matchWinnerId = $match->player2_user_id;
        }

        // 3. Persistir ou Encerrar
        if ($matchWinnerId) {
            $this->processMatchEnd($match, $matchWinnerId);
        } else {
            $match->save();
        }
    }

    /**
     * Lógica de entrada do Player 2 numa Match existente.
     */
    public function joinMatch(GameMatch $match, User $player2)
    {
        if ($match->player2_user_id) return; // Já está ocupada

        // Cobrar Stake ao P2
        $this->transactionService->process($player2, 'Match stake', -$match->stake, null, $match->id);

        $match->update([
            'player2_user_id' => $player2->id,
            'status' => 'Playing',
            'began_at' => now(), // Reinicia o contador de tempo quando o jogo realmente começa
        ]);
    }

    /**
     * Lógica centralizada de criação de Match.
     * Suporta criação "Pending" (só P1) ou "Playing" (P1 e P2).
     */
    public function createMatch(array $data)
    {
        $p1 = User::findOrFail($data['player1_id']);
        $p2 = User::findOrFail($data['player2_id']); // Obrigatório

        // Cobrança imediata a ambos
        $this->transactionService->process($p1, 'Match stake', -$data['stake']);
        $this->transactionService->process($p2, 'Match stake', -$data['stake']);

        return GameMatch::create([
            'type'            => $data['type'],
            'player1_user_id' => $p1->id,
            'player2_user_id' => $p2->id,
            'status'          => 'Playing', // Nasce logo a jogar
            'began_at'        => now(),
            'stake'           => $data['stake'],
            'player1_marks'   => 0,
            'player2_marks'   => 0,
        ]);
    }

    /**
     * Encerra a partida, define vencedor/perdedor e processa o pagamento.
     */
    private function processMatchEnd(GameMatch $match, $winnerId)
    {
        $match->status = 'Ended';
        $match->winner_user_id = $winnerId;
        $match->loser_user_id = ($winnerId == $match->player1_user_id)
            ? $match->player2_user_id
            : $match->player1_user_id;

        $match->ended_at = now();

        if ($match->began_at) {
            $match->total_time = Carbon::parse($match->began_at)->diffInSeconds(now());
        }

        // Prémio: Soma dos Stakes - 1 moeda de comissão
        $prize = ($match->stake * 2) - 1;
        $winner = User::find($winnerId);

        if ($winner && $prize > 0) {
            $this->transactionService->process(
                $winner,
                'Match payout',
                $prize,
                null,
                $match->id,
                ['commission' => 1]
            );
        }

        $match->save();
    }
}
