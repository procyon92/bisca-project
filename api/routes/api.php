<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\GameController;
use App\Services\GameTransactionService;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Rota de Teste
Route::get('/metadata', function (Request $request) {
    return [
        'name' => 'DAD 2025/26 Bisca API',
        'version' => '0.0.1',
    ];
});

// --- R1: Login Endpoint (Público) ---
Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);


// --- Rotas Protegidas (Requerem Login) ---
Route::middleware('auth:sanctum')->group(function () {

    // --- AUTENTICAÇÃO E UTILIZADORES ---
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/users/me', function (Request $request) {
        return $request->user();
    });

    // CRUD de Users (index, show, update, delete)
    Route::apiResource('users', UserController::class);


    // --- TRANSAÇÕES E ECONOMIA ---
    Route::get('/transactions', [TransactionController::class, 'index']);
    Route::post('/transactions', [TransactionController::class, 'store']);
    Route::get('/admin/transactions', [TransactionController::class, 'indexAdmin']);

    // Rota de Teste de Economia
    Route::post('/test/economy', function (Request $request) {
        $user = $request->user();
        $action = $request->input('action');
        $points = $request->input('points', 61);
        $fakeGameId = null;

        if ($action === 'entry') {
            $success = GameTransactionService::deductEntryFee($user, $fakeGameId);
            if (!$success) return response()->json(['status' => 'error', 'message' => 'Saldo insuficiente!'], 400);
            return response()->json(['status' => 'success', 'message' => 'Cobrou 2 moedas.', 'new_balance' => $user->coins_balance]);
        }
        if ($action === 'win') {
            $reward = GameTransactionService::creditWin($user, $points, $fakeGameId);
            return response()->json(['status' => 'success', 'message' => "Ganhou $reward moedas.", 'new_balance' => $user->coins_balance]);
        }
        if ($action === 'draw') {
            $refund = GameTransactionService::creditDraw($user, $fakeGameId);
            return response()->json(['status' => 'success', 'message' => "Reembolso de $refund moeda.", 'new_balance' => $user->coins_balance]);
        }
        return response()->json(['error' => 'Ação inválida. Use action: entry, win ou draw']);
    });


    // --- JOGOS (GAMES) ---

    // 1. Listas Específicas (DEVEM VIR ANTES DE /{game})
    // ---------------------------------------------------

    // Rota do Lobby (Jogos Pendentes)
    Route::get('/games/lobby', [GameController::class, 'lobby']);

    // Histórico Pessoal
    Route::get('/games/history', [GameController::class, 'index']);

    // Histórico Admin
    Route::get('/admin/games/history', [GameController::class, 'indexAdmin']);

    // Leaderboard
    Route::get('/leaderboard/global', [GameController::class, 'getGlobalLeaderboard']);

    // Estatísticas
    Route::get('/statistics/personal', [GameController::class, 'getPersonalStatistics']);


    // 2. Operações CRUD de Jogos
    // ---------------------------------------------------

    // Criar Jogo (Lobby - Create Pending)
    Route::post('/games', [GameController::class, 'store']);

    // Ler Jogo (Detalhes)
    Route::get('/games/{game}', [GameController::class, 'show']);

    // Atualizar Jogo (Fim de Jogo / Join Player 2)
    Route::put('/games/{game}', [GameController::class, 'update']);

    Route::middleware('auth:sanctum')->group(function () {
    // ... outras rotas ...
    Route::delete('/games/{game}', [GameController::class, 'destroy']);
});
});
