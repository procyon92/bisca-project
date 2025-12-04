<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateUserRequest; // <--- Importante: Usar o teu Request personalizado
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request; // Usado apenas no store ou index se necessário
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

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

    // ... destroy ...
}