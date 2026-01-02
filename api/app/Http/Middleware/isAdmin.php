<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class IsAdmin
{
    /**
     * G5/NF7: Verifica se o utilizador autenticado tem privilégios de administrador.
     * Restringe o acesso a rotas de gestão de utilizadores e monitorização financeira.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        /**
         * 1. Verifica se existe um utilizador autenticado via Sanctum.
         * 2. Valida se o tipo é 'A' (Administrator) conforme o esquema da BD.
         */
        if (!$user || $user->type !== 'A') {
            return response()->json([
                'message' => 'Acesso negado. Esta funcionalidade é exclusiva para administradores.',
                'error' => 'admin_required'
            ], 403); // Forbidden
        }

        return $next($request);
    }
}
