<?php

namespace App\Http\Controllers;

use App\Models\User; // <--- Importante: Falta isto para criar utilizadores
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash; // <--- Importante: Falta isto para encriptar a password
use App\Models\CoinTransaction;
use App\Models\CoinTransactionType;
use Illuminate\Support\Facades\DB; // Para usar transações de base de dados

class AuthController extends Controller
{
    /**
     * Regista um novo utilizador (Jogador).
     */
    public function register(Request $request)
    {
        // 1. Validar os dados
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'nickname' => 'required|string|max:20|unique:users',
            'password' => 'required|string|min:3',
            'photo' => 'nullable|image|max:4096',
        ]);

        // Tratar da foto (igual ao que já tinhas)
        $photoFilename = null;
        if ($request->hasFile('photo')) {
            $path = $request->file('photo')->store('photos', 'public');
            $photoFilename = basename($path);
        }

        // 2. Usar DB Transaction para garantir que cria User + Moedas ao mesmo tempo
        // Se um falhar, o outro não é criado.
        $user = DB::transaction(function () use ($validated, $photoFilename) {

            // A. Criar o Utilizador com 10 moedas
            $newUser = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'nickname' => $validated['nickname'],
                'password' => Hash::make($validated['password']),
                'type' => 'P',
                'coins_balance' => 10, // <--- AQUI ESTÁ O BÓNUS DE REGISTO [cite: 51, 78]
                'blocked' => 0,
                'photo_avatar_filename' => $photoFilename,
            ]);

            // B. Criar o Registo na Tabela de Transações (Obrigatório pelo enunciado [cite: 58])
            // Procura o tipo de transação "bonus" (ou como estiver na tua BD)
            $bonusType = CoinTransactionType::where('name', 'bonus')->first();

            // Só cria o registo se o tipo de transação existir na BD
            if ($bonusType) {
                CoinTransaction::create([
                    'user_id' => $newUser->id,
                    'coin_transaction_type_id' => $bonusType->id,
                    'transaction_datetime' => now(),
                    'coins' => 10, // Valor positivo porque é um crédito
                ]);
            }

            return $newUser;
        });

        // 3. Login automático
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

        if (!Auth::attempt($credentials)) {
            return response()->json(['message' => 'Credenciais inválidas'], 401);
        }

        $user = Auth::user();

        if ($user->blocked) {
            Auth::guard('web')->logout();
            return response()->json(['message' => 'A sua conta está bloqueada. Contacte o administrador.'], 403);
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
