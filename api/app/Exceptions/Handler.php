<?php

namespace App\Exceptions;

use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Validation\ValidationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Throwable;

class Handler extends ExceptionHandler
{
    /**
     * Lista de inputs que nunca serão incluídos em logs ou sessões por segurança.
     * NF7: Proteção de dados sensíveis.
     */
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
    ];

    /**
     * Registo de callbacks de reporte (opcional).
     */
    public function register(): void
    {
        $this->reportable(function (Throwable $e) {
            //
        });
    }

    /**
     * NF2/NF5: Renderiza as exceções em respostas JSON uniformes.
     * Garante usabilidade e conformidade com o protocolo REST.
     */
    public function render($request, Throwable $e)
    {
        // Intercetar apenas pedidos API ou que esperem JSON
        if ($request->is('api/*') || $request->wantsJson()) {

            // 1. Erros de Validação (422) - Requisito NF6
            // Usado no Registo, Compra de Moedas (Gateway) e Perfil
            if ($e instanceof ValidationException) {
                return response()->json([
                    'message' => 'Os dados fornecidos são inválidos.',
                    'errors' => $e->errors(),
                ], 422);
            }

            // 2. Erros de Autenticação (401) - Requisito G1
            if ($e instanceof AuthenticationException) {
                return response()->json([
                    'message' => 'Sessão não iniciada ou expirada.',
                ], 401);
            }

            // 3. Erros de Autorização (403) - Requisito G5/NF7
            // Ex: Jogador a tentar aceder a estatísticas de Admin
            if ($e instanceof AccessDeniedHttpException) {
                return response()->json([
                    'message' => 'Não tem permissão para realizar esta ação.',
                ], 403);
            }

            // 4. Recurso Não Encontrado (404)
            // Ex: Jogo ou Transação inexistente
            if ($e instanceof ModelNotFoundException || $e instanceof NotFoundHttpException) {
                return response()->json([
                    'message' => 'O recurso solicitado não foi encontrado.',
                ], 404);
            }

            // 5. Método Não Permitido (405)
            // Ex: Tentar fazer POST numa rota de leitura exclusiva (Read-Only)
            if ($e instanceof MethodNotAllowedHttpException) {
                return response()->json([
                    'message' => 'Método HTTP não permitido para este endpoint.',
                ], 405);
            }

            // 6. Erro Genérico do Servidor (500)
            // NF8: Em produção, esconde detalhes técnicos por segurança
            if (!config('app.debug')) {
                return response()->json([
                    'message' => 'Ocorreu um erro interno no servidor. Por favor, tente mais tarde.',
                ], 500);
            }
        }

        return parent::render($request, $e);
    }
}
