<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\CoinTransaction;
use App\Models\CoinTransactionType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class AuthController extends Controller
{
    /**
     * Regista um novo utilizador (Jogador) + Dá Bónus.
     */
    public function register(Request $request)
    {
        // 1. Validar os dados de entrada
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'nickname' => 'required|string|max:20|unique:users',
            'password' => 'required|string|min:3',
            'photo' => 'nullable|image|max:4096',
        ]);

        // Tratar do upload da foto (se existir)
        $photoFilename = null;
        if ($request->hasFile('photo')) {
            $path = $request->file('photo')->store('photos', 'public');
            $photoFilename = basename($path);
        }

        // 2. Transação de Base de Dados (Cria User + Bónus ou falha tudo)
        $user = DB::transaction(function () use ($validated, $photoFilename) {

            // A. Criar o Utilizador com 10 moedas
            $newUser = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'nickname' => $validated['nickname'],
                'password' => Hash::make($validated['password']),
                'type' => 'P',           // Player
                'coins_balance' => 10,   // Saldo inicial (Bónus)
                'blocked' => 0,
                'photo_avatar_filename' => $photoFilename,
            ]);

            // B. Registar o Bónus no Histórico (Requisito obrigatório)
            // Tenta encontrar o tipo 'bonus', se não existir cria um genérico
            $bonusType = CoinTransactionType::firstOrCreate(
                ['name' => 'bonus'],
                ['type' => 'C'] // Crédito
            );

            CoinTransaction::create([
                'user_id' => $newUser->id,
                'coin_transaction_type_id' => $bonusType->id,
                'transaction_datetime' => now(),
                'coins' => 10, // Valor positivo
                'custom' => json_encode(['description' => 'Welcome Bonus']),
            ]);

            return $newUser;
        });

        // 3. Login automático após registo
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
        ], 201);
    }

    /**
     * Trata o login do utilizador e devolve o token.
     */
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        // Verificar se o email existe primeiro
        $user = User::where('email', $request->email)->first();

        if (!$user) {
            return response()->json([
                'message' => 'Não existe nenhuma conta com esse email. Podes registar-te abaixo!'
            ], 404);
        }

        // Verificar password
        if (!Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'A password está incorreta.'
            ], 401);
        }

        // Verificar bloqueio
        if ($user->blocked) {
            return response()->json([
                'message' => 'A sua conta está bloqueada. Contacte o administrador.'
            ], 403);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
        ]);
    }

    /**
     * Trata o logout (apaga o token).
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Sessão terminada com sucesso'
        ]);
    }
}
