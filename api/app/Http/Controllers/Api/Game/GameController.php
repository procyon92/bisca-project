<?php

namespace App\Http\Controllers\Api\Game;

use App\Http\Controllers\Controller;
use App\Models\Game;
use App\Models\GameMatch;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Http\Resources\GameResource;
use App\Services\GameTransactionService;

class GameController extends Controller
{
    protected $transactionService;

    public function __construct(GameTransactionService $transactionService)
    {
        $this->transactionService = $transactionService;
    }

    /**
     * G4: HISTÓRICO UNIFICADO
     */
    public function userHistory(Request $request)
    {
        $userId = $request->user()->id;

        $matches = GameMatch::where(function ($q) use ($userId) {
            $q->where('player1_user_id', $userId)->orWhere('player2_user_id', $userId);
        })
            ->with(['player1', 'player2', 'winner', 'games'])
            ->where('status', 'Ended')
            ->get()
            ->map(function ($match) {
                $match->is_match_entry = true;
                if (is_null($match->player1_marks) || is_null($match->player2_marks)) {
                    $match->player1_marks = $match->games->where('winner_user_id', $match->player1_user_id)->count();
                    $match->player2_marks = $match->games->where('winner_user_id', $match->player2_user_id)->count();
                }
                return $match;
            });

        $standalones = Game::whereNull('match_id')
            ->where(function ($q) use ($userId) {
                $q->where('player1_user_id', $userId)->orWhere('player2_user_id', $userId);
            })
            ->with(['player1', 'player2', 'winner'])
            ->where('status', 'Ended')
            ->get()
            ->map(function ($game) {
                $game->is_match_entry = false;
                return $game;
            });

        $fullHistory = $matches->concat($standalones)->sortByDesc(function ($item) {
            return $item->began_at;
        })->values();

        $perPage = 10;
        $currentPage = (int) $request->query('page', 1);
        $total = $fullHistory->count();
        $lastPage = (int) ceil($total / $perPage);
        $paginatedItems = $fullHistory->forPage($currentPage, $perPage)->values();
        $from = $total ? ($currentPage - 1) * $perPage + 1 : 0;
        $to = $total ? min($currentPage * $perPage, $total) : 0;

        return response()->json([
            'data' => $paginatedItems,
            'meta' => [
                'total' => $total,
                'current_page' => $currentPage,
                'last_page' => $lastPage,
                'from' => $from, 
                'to' => $to,    
                'per_page' => $perPage
            ]
        ]);
    }

    /**
     * G3: INICIALIZAÇÃO DE JOGO
     */
    /**
     * G3: INICIALIZAÇÃO DE JOGO
     */
    public function initGame(Request $request)
    {
        $validated = $request->validate([
            'player1_id' => 'required|exists:users,id',
            'player2_id' => 'nullable|exists:users,id',
            'type' => 'required|in:3,9',
            'stake' => 'required|integer|min:2|max:100',
            'is_match' => 'required|boolean',
            // Validamos o mode para saber se cobramos, mas não o guardamos na BD
            'mode' => 'required|in:single,multi',
        ]);

        return DB::transaction(function () use ($validated) {
            $p1 = User::findOrFail($validated['player1_id']);
            $matchId = null;
            $p2Id = $validated['player2_id'] ?? null;
            $gameStatus = 'Playing'; // Singleplayer começa logo a jogar

            if ($validated['is_match']) {
                // MATCH (Sempre Multiplayer e Pago)
                $matchController = app(GameMatchController::class);
                $match = $matchController->createMatch($validated);
                $matchId = $match->id;
                $p2Id = $validated['player2_id'];
            } else {
                // STANDALONE
                if ($validated['mode'] === 'multi') {
                    // Multiplayer: Cobra 2 moedas
                    $this->transactionService->process($p1, 'Game fee', -2);

                    if ($p2Id) {
                        // Se já convidou alguém diretamente
                        $p2 = User::findOrFail($p2Id);
                        $this->transactionService->process($p2, 'Game fee', -2);
                    } else {
                        // Se não tem P2, fica 'Pending' à espera de alguém no Lobby
                        $gameStatus = 'Pending';
                    }
                }
                // Se for 'single', NÃO cobra nada e o P2 mantém-se NULL
            }

            $game = Game::create([
                'type' => $validated['type'],
                'status' => $gameStatus, // Pending se for multi sem P2, Playing se for single
                'player1_user_id' => $p1->id,
                'player2_user_id' => $p2Id,
                'match_id' => $matchId,
                'began_at' => now(),
                // Removido: 'mode' => ... (Não guardamos na BD)
            ]);

            return response()->json([
                'id' => $game->id,
                'match_id' => $matchId,
                'message' => 'Jogo iniciado com sucesso.'
            ], 201);
        });
    }

    /**
     * JOIN GAME (Player 2 entra)
     */
    public function join(Request $request, Game $game)
    {
        $user = $request->user();

        // Bloqueio Lógico: Se o jogo está 'Playing' e não tem Player 2, assumimos que é Singleplayer.
        // Ninguém pode entrar num jogo Singleplayer a decorrer.
        if ($game->status === 'Playing' && $game->player2_user_id === null) {
            return response()->json(['message' => 'Não podes entrar neste jogo.'], 403);
        }

        if ($game->player2_user_id !== null) {
            return response()->json(['message' => 'Este jogo já está cheio.'], 409);
        }

        if ($game->player1_user_id == $user->id) {
            return response()->json(['message' => 'Não podes jogar contra ti próprio.'], 400);
        }

        return DB::transaction(function () use ($game, $user) {
            // Se chegou aqui, é um jogo Multiplayer Standalone que estava 'Pending'

            if ($game->match_id) {
                // Lógica de Match (se aplicável)
                $match = GameMatch::findOrFail($game->match_id);
                app(GameMatchController::class)->joinMatch($match, $user);
            } else {
                // Cobra as 2 moedas a quem entra
                $this->transactionService->process($user, 'Game fee', -2);
            }

            $game->update([
                'player2_user_id' => $user->id,
                'status' => 'Playing'
            ]);

            return response()->json([
                'message' => 'Entraste no jogo com sucesso.',
                'game' => new GameResource($game)
            ]);
        });
    }

    /**
     * G3: FINALIZAR JOGO
     */
    public function completeGame(Request $request, Game $game)
    {
        $validated = $request->validate([
            'winner_id' => 'nullable|exists:users,id',
            'player1_points' => 'required|integer|min:0|max:120',
            'player2_points' => 'required|integer|min:0|max:120',
            'end_reason' => 'required|string',
        ]);

        return DB::transaction(function () use ($validated, $game) {
            if ($game->status === 'Ended') {
                return response()->json(['message' => 'Jogo já finalizado.'], 400);
            }

            $endTime = now();
            $totalSeconds = $game->began_at ? $game->began_at->diffInSeconds($endTime) : 0;

            $game->update([
                'status' => 'Ended',
                'winner_user_id' => $validated['winner_id'],
                'loser_user_id' => $this->getLoserId($game, $validated['winner_id']),
                'player1_points' => $validated['player1_points'],
                'player2_points' => $validated['player2_points'],
                'is_draw' => ($validated['player1_points'] == 60 && $validated['player2_points'] == 60),
                'ended_at' => $endTime,
                'total_time' => $totalSeconds,
            ]);

            if ($game->match_id) {
                app(GameMatchController::class)->updateMatchProgress($game, $validated);
            } else {
                $this->handleStandalonePayouts($game);
            }

            return new GameResource($game->load(['player1', 'player2', 'winner']));
        });
    }

    private function handleStandalonePayouts(Game $game)
    {
        // DETEÇÃO DE SINGLEPLAYER SEM COLUNA 'MODE':
        // Se o jogo acabou e não tem Player 2 (ID é null), então foi contra o Bot.
        // Em Singleplayer não há prémios nem moedas.
        if ($game->player2_user_id === null) {
            return;
        }

        // Lógica normal para Multiplayer
        if ($game->is_draw) {
            $this->transactionService->refundDraw($game->player1, $game->id);
            $this->transactionService->refundDraw($game->player2, $game->id);
            return;
        }

        if (!$game->winner_user_id)
            return;

        $winnerPoints = ($game->winner_user_id == $game->player1_user_id) ? $game->player1_points : $game->player2_points;
        $prize = ($winnerPoints == 120) ? 6 : (($winnerPoints >= 91) ? 4 : 3);

        $this->transactionService->process($game->winner, 'Game payout', $prize, $game->id);
    }

    private function getLoserId($model, $winnerId)
    {
        if (!$winnerId)
            return null;
        return ($winnerId == $model->player1_user_id) ? $model->player2_user_id : $model->player1_user_id;
    }

    /**
     * G5: HISTÓRICO GLOBAL (Apenas para Admins)
     * Nota: Assegura-te que a rota para isto tem o middleware 'isAdmin'
     */
    public function globalHistory(Request $request)
    {
        // 1. Buscamos TODOS os Matches terminados (Sem filtrar por user)
        $matches = GameMatch::with(['player1', 'player2', 'winner', 'games'])
            ->where('status', 'Ended')
            ->orderBy('began_at', 'desc') // Ordenar logo aqui ajuda na performance
            ->get()
            ->map(function ($match) {
                $match->is_match_entry = true;
                // Recalcular marcas se necessário (fallback)
                if (is_null($match->player1_marks) || is_null($match->player2_marks)) {
                    $match->player1_marks = $match->games->where('winner_user_id', $match->player1_user_id)->count();
                    $match->player2_marks = $match->games->where('winner_user_id', $match->player2_user_id)->count();
                }
                return $match;
            });

        // 2. Buscamos TODOS os Jogos Standalone terminados
        $standalones = Game::whereNull('match_id')
            ->with(['player1', 'player2', 'winner'])
            ->where('status', 'Ended')
            ->orderBy('began_at', 'desc')
            ->get()
            ->map(function ($game) {
                $game->is_match_entry = false;
                return $game;
            });

        // 3. Juntar e Ordenar
        $fullHistory = $matches->concat($standalones)->sortByDesc(function ($item) {
            return $item->began_at;
        })->values();

        // 4. Paginação Manual
        $perPage = 10;
        $currentPage = (int) $request->query('page', 1);
        $total = $fullHistory->count();
        $lastPage = (int) ceil($total / $perPage);
        $paginatedItems = $fullHistory->forPage($currentPage, $perPage)->values();
        $from = $total ? ($currentPage - 1) * $perPage + 1 : 0;
        $to = $total ? min($currentPage * $perPage, $total) : 0;

        return response()->json([
            'data' => $paginatedItems,
            'meta' => [
                'total' => $total,
                'current_page' => $currentPage,
                'last_page' => $lastPage,
                'from' => $from,
                'to' => $to,
                'per_page' => $perPage
            ]
        ]);
    }
}
