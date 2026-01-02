<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\User\UserController;
use App\Http\Controllers\Api\Admin\UserManagementController;
use App\Http\Controllers\Api\Admin\GlobalStatsController;
use App\Http\Controllers\Api\Store\PurchaseController;
use App\Http\Controllers\Api\Store\TransactionController;
use App\Http\Controllers\Api\Game\GameController;
use App\Http\Controllers\Api\Game\GameMatchController;
use App\Http\Controllers\Api\LeaderboardController;
use App\Http\Controllers\Api\FileController;

/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/
Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);
// G1: Rota para recuperar conta apagada (Soft Delete)
// Esta rota deve estar FORA do middleware 'auth:sanctum'
Route::post('auth/restore', [AuthController::class, 'restore']);
Route::get('/leaderboard', [LeaderboardController::class, 'index']);
Route::get('/stats/summary', [GlobalStatsController::class, 'summary']);
Route::get('/files/photos_avatars/{filename}', [FileController::class, 'show']);

// REMOVIDO DAQUI: As rotas 'games' estavam aqui fora, sem proteção.

/*
|--------------------------------------------------------------------------
| Protected Routes (Auth Required - NF7)
|--------------------------------------------------------------------------
*/
Route::middleware(['auth:sanctum', 'not_blocked'])->group(function () {

    // --- WebSockets Internal Routes (MOVIDO PARA AQUI) ---
    // Agora o Laravel sabe quem é o utilizador através do Token enviado pelo Node.js
    Route::prefix('games')->group(function () {
        Route::post('/init', [GameController::class, 'initGame']);
        Route::post('/{game}/join', [GameController::class, 'join']); // A rota crítica
        Route::post('/{game}/complete', [GameController::class, 'completeGame']);
    });

    // --- Perfil e Sessão (G1) ---
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/users/me', [AuthController::class, 'me']);
    Route::apiResource('users', UserController::class)->only(['show', 'update', 'destroy']);
    Route::post('/files/photos_avatars', [FileController::class, 'store']);

    // --- Economia e Carteira (G2) ---
    Route::post('/purchases', [PurchaseController::class, 'store']);
    Route::get('/my/transactions', [TransactionController::class, 'index']);

    // --- Histórico e Jogos (G3 / G4) ---
    Route::get('/games/history', [GameController::class, 'userHistory']);

    Route::apiResource('games', GameController::class)->except(['destroy', 'index']);
    Route::apiResource('matches', GameMatchController::class)->except(['destroy']);

    /*
    |--------------------------------------------------------------------------
    | Admin Only Routes
    |--------------------------------------------------------------------------
    */
    Route::middleware(['isAdmin'])->prefix('admin')->group(function () {
        Route::get('/users', [UserManagementController::class, 'index']);
        Route::post('/users', [UserManagementController::class, 'store']);
        Route::patch('/users/{user}/block', [UserManagementController::class, 'toggleBlock']);
        Route::delete('/users/{user}', [UserManagementController::class, 'destroy']);

        Route::get('/stats', [GlobalStatsController::class, 'index']);
        Route::get('/transactions', [TransactionController::class, 'indexAdmin']);
        Route::get('/games', [GameController::class, 'globalHistory']);
    });
});
