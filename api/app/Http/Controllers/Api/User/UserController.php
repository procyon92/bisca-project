<?php

namespace App\Http\Controllers\Api\User;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Models\Game;
use App\Models\CoinTransaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    /**
     * G1: Devolve os dados do perfil do utilizador.
     * Route: GET /api/users/{user}
     */
    public function show(User $user)
    {
        // O UserResource garante que dados sensíveis não são expostos indevidamente.
        return new UserResource($user);
    }

    /**
     * G1: Atualiza o perfil do utilizador (Email, Nickname, Foto, Password).
     * Route: PATCH/PUT /api/users/{user}
     */
    public function update(UpdateProfileRequest $request, User $user)
    {
        // NF7: Autorização via Policy ou verificação direta (Próprio ou Admin).
        $this->authorize('update', $user);

        $validated = $request->validated();

        // Gestão de Avatar: Substituição ou Remoção
        if ($request->boolean('delete_photo') || $request->hasFile('photo_file')) {
            if ($user->photo_avatar_filename) {
                Storage::disk('public')->delete('photos_avatars/' . $user->photo_avatar_filename);
                $user->photo_avatar_filename = null;
            }
        }

        if ($request->hasFile('photo_file')) {
            $path = $request->file('photo_file')->store('photos_avatars', 'public');
            $user->photo_avatar_filename = basename($path);
        }

        // Atualização dos campos básicos
        $user->fill([
            'name'     => $validated['name'],
            'email'    => $validated['email'],
            'nickname' => $validated['nickname'] ?? null,
        ]);

        if (!empty($validated['password'])) {
            $user->password = Hash::make($validated['password']);
        }

        if ($request->user()->type === 'A' && $request->has('type')) {
            $newType = $request->input('type');
            if ($user->id === $request->user()->id && $newType !== 'A') {
                return response()->json(['message' => 'Não pode remover os seus próprios privilégios.'], 403);
            }
            if (in_array($newType, ['A', 'P'])) {
                $user->type = $newType;
            }
        }

        $user->save();

        return new UserResource($user);
    }

    /**
     * G1/G5: Remoção de conta com lógica de integridade de dados.
     * Route: DELETE /api/users/{user}
     */
    public function destroy(Request $request, User $user)
    {
        $this->authorize('delete', $user);

        // G5: Administradores não podem remover a própria conta.
        if ($user->type === 'A' && $request->user()->id === $user->id) {
            return response()->json(['message' => 'Administradores não podem apagar a própria conta.'], 403);
        }

        // G1: Exigir confirmação de password se o próprio estiver a apagar a conta.
        if ($request->user()->id === $user->id) {
            $request->validate(['password' => 'required|string']);
            if (!Hash::check($request->password, $user->password)) {
                return response()->json([
                    'message' => 'A password introduzida está incorreta.',
                ], 422);
            }
        }

        // G5: Verificar se existe atividade (Transações ou Jogos Multiplayer).
        $hasActivity = CoinTransaction::where('user_id', $user->id)->exists() ||
                       Game::where('player1_user_id', $user->id)->orWhere('player2_user_id', $user->id)->exists();

        return DB::transaction(function () use ($user, $hasActivity) {
            if ($hasActivity) {
                // G1/G5: Soft-Delete para preservar integridade dos registos.
                // O utilizador perde todas as moedas associadas.
                $user->update(['coins_balance' => 0]);
                $user->delete();

                return response()->json(['message' => 'A conta foi desativada com sucesso. O histórico foi preservado.']);
            }

            // Hard-Delete: Remoção física se não houver atividade.
            if ($user->photo_avatar_filename) {
                Storage::disk('public')->delete('photos_avatars/' . $user->photo_avatar_filename);
            }
            $user->forceDelete();

            return response()->json(['message' => 'A conta e todos os dados associados foram eliminados permanentemente.']);
        });
    }
}
