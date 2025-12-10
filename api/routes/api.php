<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\UserController; // <--- 1. Importante: Importar o UserController
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\GameController;    
use App\Services\GameTransactionService;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Rota de Teste (já deves ter esta)
Route::get('/metadata', function (Request $request) {
    return [
        'name' => 'DAD 2025/26 Bisca API',
        'version' => '0.0.1',
    ];
});

// --- R1: Login Endpoint (Público) ---

// Qualquer pessoa pode tentar fazer login
Route::post('/login', [AuthController::class, 'login']);


// --- Rotas Protegidas (Requerem Login) ---

// O middleware 'auth:sanctum' verifica se o pedido tem um token válido
Route::middleware('auth:sanctum')->group(function () {

    // Rota de Logout
    Route::post('/logout', [AuthController::class, 'logout']);

    // R1: Endpoint Autenticado (Retorna o utilizador logado)
    Route::get('/users/me', function (Request $request) {
        return $request->user();
    });

    // Isto cria automaticamente as rotas para index, show, update, etc.
    // Incluindo o PUT /api/users/{id} que o teu erro 404 está a pedir.
    Route::apiResource('users', UserController::class);

    // 3. TRANSAÇÕES E LOJA (TransactionController)
    // Ver o histórico de moedas (Tabela)
    Route::get('/transactions', [TransactionController::class, 'index']);

    // Comprar moedas na loja (Botão Comprar)
    Route::post('/transactions', [TransactionController::class, 'store']);


    // Rota para Administradores verem tudo
    Route::get('/admin/transactions', [TransactionController::class, 'indexAdmin']);

    Route::post('/test/economy', function (Request $request) {
        $user = $request->user();
        $action = $request->input('action'); // 'entry', 'win', 'draw'
        $points = $request->input('points', 61);

        // ID fictício só para o teste não falhar na BD
        $fakeGameId = null;

        // TESTE 1: Gastar moedas (Entrada)
        if ($action === 'entry') {
            $success = GameTransactionService::deductEntryFee($user, $fakeGameId);

            if (!$success) {
                return response()->json(['status' => 'error', 'message' => 'Saldo insuficiente!'], 400);
            }
            return response()->json([
                'status' => 'success',
                'message' => 'Cobrou 2 moedas de entrada.',
                'new_balance' => $user->coins_balance
            ]);
        }

        // TESTE 2: Ganhar moedas (Vitória)
        if ($action === 'win') {
            $reward = GameTransactionService::creditWin($user, $points, $fakeGameId);
            return response()->json([
                'status' => 'success',
                'message' => "Venceu com $points pontos. Ganhou $reward moedas.",
                'new_balance' => $user->coins_balance
            ]);
        }

        // TESTE 3: Empate
        if ($action === 'draw') {
            $refund = GameTransactionService::creditDraw($user, $fakeGameId);
            return response()->json([
                'status' => 'success',
                'message' => "Empate. Recebeu reembolso de $refund moeda.",
                'new_balance' => $user->coins_balance
            ]);
        }

        return response()->json(['error' => 'Ação inválida. Use action: entry, win ou draw']);
    });

    // G4: Histórico Pessoal
    Route::get('/games/history', [GameController::class, 'index']);

    // G4: Leaderboard Global
    Route::get('/leaderboard/global', [GameController::class, 'getGlobalLeaderboard']);

    // G5: Histórico Admin
    Route::get('/admin/games/history', [GameController::class, 'indexAdmin']);

    // G3 & Backend Logic: Guardar jogo (Singleplayer ignorado aqui)
    Route::post('/games', [GameController::class, 'store']);

    // G4: Estatísticas Pessoais (Dashboard)
    Route::get('/statistics/personal', [GameController::class, 'getPersonalStatistics']);

    // G4: Detalhe de um jogo (IMPORTANTE: colocar depois das rotas específicas como /history)
    // Se colocares antes, o Laravel pode confundir "history" com um ID.
    Route::get('/games/{game}', [GameController::class, 'show']);
});

Route::post('/register', [AuthController::class, 'register']);
