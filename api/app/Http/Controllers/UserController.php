<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateUserRequest; // <--- Importante: Usar o teu Request personalizado
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request; // Usado apenas no store ou index se necessário
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use App\Models\Game;
use App\Models\CoinTransaction;

class UserController extends Controller
{
    // ... index, store, show mantêm-se iguais ...

    /**
     * Update usando o UpdateUserRequest
     */
    public function update(UpdateUserRequest $request, User $user)
    {
        // 1. Autorização (Verifica se é o próprio ou Admin)
        if ($request->user()->id !== $user->id && $request->user()->type !== 'A') {
            return response()->json(['message' => 'Não tens permissão.'], 403);
        }

        // 2. Obter os dados já validados (O UpdateUserRequest já tratou de tudo)
        $validated = $request->validated();

        // --- 1. LÓGICA DE APAGAR FOTO (NOVO) ---
        if ($request->boolean('delete_photo')) {
            // Se existir foto antiga no disco, apaga-a
            if ($user->photo_avatar_filename && Storage::disk('public')->exists('photos/' . $user->photo_avatar_filename)) {
                Storage::disk('public')->delete('photos/' . $user->photo_avatar_filename);
            }
            // Define como NULL na base de dados
            $user->photo_avatar_filename = null;
        }

        // 3. Lógica da Foto
        if ($request->hasFile('photo')) {
            if ($user->photo_avatar_filename && Storage::disk('public')->exists('photos/' . $user->photo_avatar_filename)) {
                Storage::disk('public')->delete('photos/' . $user->photo_avatar_filename);
            }
            $path = $request->file('photo')->store('photos', 'public');
            $user->photo_avatar_filename = basename($path);
        }

        // 4. Atualizar campos (usamos os dados validados)
        $user->name = $validated['name'];
        $user->email = $validated['email'];
        $user->nickname = $validated['nickname'];

        // 5. Password (se existir no array validado)
        if (!empty($validated['password'])) {
            $user->password = Hash::make($validated['password']);
        }

        $user->save();

        return new UserResource($user);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, User $user)
    {
        // 1. Verificar permissões e validação da password (igual a antes)
        if ($request->user()->id !== $user->id && $request->user()->type !== 'A') {
            return response()->json(['message' => 'Não tens permissão.'], 403);
        }

        if ($user->type === 'A' && $request->user()->id === $user->id) {
            return response()->json(['message' => 'Administradores não podem apagar a própria conta.'], 403);
        }

        $request->validate(['password' => 'required|string']);

        if (!Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'Password incorreta.',
                'errors' => ['password' => ['A password introduzida está errada.']]
            ], 422);
        }

        // --- 2. LÓGICA DE APAGAR (NOVO) ---

        // Verificar se tem Transações
        $hasTransactions = CoinTransaction::where('user_id', $user->id)->exists();

        // Verificar se tem Jogos (Multijogador) - como player 1 OU player 2
        $hasGames = Game::where('player1_user_id', $user->id)
            ->orWhere('player2_user_id', $user->id)
            ->exists();

        if ($hasTransactions || $hasGames) {
            // CAMINHO SOFT DELETE
            // Tem histórico, por isso apenas marcamos como apagado (deleted_at).
            // O histórico mantém-se na BD conforme exigido.
            $user->delete();
            $message = 'Conta desativada. O histórico foi mantido.';
        } else {
            // CAMINHO HARD DELETE
            // Não tem histórico nenhum. Apaga-se fisicamente da BD.
            // As moedas são perdidas (porque o user desaparece)[cite: 80].

            // Primeiro apagamos a foto física se existir
            if ($user->photo_avatar_filename && Storage::disk('public')->exists('photos/' . $user->photo_avatar_filename)) {
                Storage::disk('public')->delete('photos/' . $user->photo_avatar_filename);
            }

            // Força a remoção total da base de dados
            $user->forceDelete();
            $message = 'Conta e dados apagados permanentemente.';
        }

        return response()->json(['message' => $message]);
    }
}
