<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\CoinTransaction;
use App\Models\CoinTransactionType;
use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * G1: Regista um novo utilizador e atribui bónus de 10 moedas.
     * Route: POST /api/register
     */
    public function register(Request $request)
    {
        $user = User::withTrashed()->where('email', $request->email)->first();

        if ($user && $user->trashed()) {
            return response()->json([
                'message' => 'Esta conta foi eliminada. Queres recuperá-la?',
                'restore_available' => true,
                'email' => $user->email
            ], 409); // 409 indica Conflito
        }
        // NF6: Validação de inputs conforme o modelo de negócio
        $validated = $request->validate([
            'name'       => 'required|string|max:255',
            'email'      => 'required|string|email|max:255|unique:users,email',
            'nickname'   => 'required|string|max:20|unique:users,nickname',
            'password'   => 'required|string|min:3|confirmed', // Mínimo 3 chars
            'photo_file' => 'nullable|image|max:4096',         // Foto opcional
        ]);

        // Gestão de Avatar
        $photoFilename = null;
        if ($request->hasFile('photo_file')) {
            $path = $request->file('photo_file')->store('photos_avatars', 'public');
            $photoFilename = basename($path);
        }

        // DB Transaction: Garante atomicidade (User + Bónus)
        $user = DB::transaction(function () use ($validated, $photoFilename) {

            // Criar o Jogador ('P') com saldo inicial
            $newUser = User::create([
                'name'                  => $validated['name'],
                'email'                 => $validated['email'],
                'nickname'              => $validated['nickname'],
                'password'              => Hash::make($validated['password']),
                'type'                  => 'P',
                'coins_balance'         => 10, // Bónus de 10 moedas
                'blocked'               => 0,
                'photo_avatar_filename' => $photoFilename,
            ]);

            // G2: Registar a transação do bónus no histórico
            $bonusType = CoinTransactionType::firstOrCreate(
                ['name' => 'bonus'],
                ['type' => 'C']
            );

            CoinTransaction::create([
                'user_id'                  => $newUser->id,
                'coin_transaction_type_id' => $bonusType->id,
                'transaction_datetime'     => now(),
                'coins'                    => 10,
                'custom'                   => ['description' => 'Welcome Bonus'],
            ]);

            return $newUser;
        });

        // Login automático via Sanctum
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'access_token' => $token,
            'token_type'   => 'Bearer',
            'user'         => new UserResource($user),
        ], 201);
    }

    public function restore(Request $request)
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::withTrashed()->where('email', $request->email)->first();

        if (!$user || !$user->trashed() || !Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Credenciais incorretas para recuperação.'], 401);
        }

        $user->restore(); // Recupera a conta [cite: 63]

        return response()->json(['message' => 'Conta recuperada com sucesso!']);
    }

    /**
     * G1: Autenticação de utilizadores.
     * Route: POST /api/login
     */
    public function login(Request $request)
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        // NF7: Verificação de credenciais e estado da conta
        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['As credenciais introduzidas estão incorretas.'],
            ]);
        }

        // G5: Bloqueio de acesso para utilizadores banidos
        if ($user->blocked) {
            return response()->json([
                'message' => 'A sua conta encontra-se bloqueada. Contacte a administração.'
            ], 403);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'access_token' => $token,
            'token_type'   => 'Bearer',
            'user'         => new UserResource($user),
        ]);
    }

    /**
     * Devolve os dados do utilizador autenticado.
     * Route: GET /api/user
     */
    public function me(Request $request)
    {
        return new UserResource($request->user());
    }

    /**
     * G1: Encerra a sessão e revoga o token.
     * Route: POST /api/logout
     */
    public function logout(Request $request)
    {
        if ($request->user()) {
            $request->user()->currentAccessToken()->delete();
        }

        return response()->json([
            'message' => 'Sessão terminada com sucesso.'
        ]);
    }
}
