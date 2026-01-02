<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureNotBlocked
{
    /**
     * G5/NF7: Verifica se o utilizador autenticado está bloqueado.
     * Impede que jogadores banidos realizem jogadas ou transações.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        // Verifica se o utilizador existe e se o campo 'blocked' está a true
        if ($user && $user->blocked) {

            // NF7: Revoga o token atual para garantir que a sessão é encerrada em todos os dispositivos
            if ($user->currentAccessToken()) {
                $user->currentAccessToken()->delete();
            }

            return response()->json([
                'message' => 'A sua conta encontra-se bloqueada. Por favor, contacte a administração.',
                'error' => 'user_blocked'
            ], 403); // Forbidden
        }

        return $next($request);
    }
}
