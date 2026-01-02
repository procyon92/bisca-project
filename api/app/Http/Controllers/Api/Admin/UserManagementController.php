<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class UserManagementController extends Controller
{
    /**
     * G5: Listar todos os utilizadores (jogadores e administradores).
     * Permite monitorização e manutenção da plataforma.
     */
    public function index(Request $request)
    {
        $query = User::query();

        // Filtro base: Por defeito mostra apenas Jogadores ('P')
        // Mas permite que o Admin mude o filtro para ver outros Admins se quiser
        if ($request->filled('type')) {
            $query->where('type', $request->query('type'));
        } else {
            // Se não for especificado, filtramos por 'P' para bater certo com o Dashboard
            $query->where('type', 'P');
        }

        // Pesquisa avançada
        if ($request->filled('search')) {
            $search = $request->query('search');
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('nickname', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->filled('blocked')) {
            $query->where('blocked', $request->query('blocked'));
        }

        // Ordenação por nome e paginação de 10 (conforme solicitado para o log) ou 20
        $users = $query->orderBy('name')->paginate(10);

        return UserResource::collection($users);
    }

    /**
     * G5: Criar uma nova conta de administrador.
     * Apenas administradores existentes podem criar outros administradores.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'     => 'required|string|max:255',
            'email'    => 'required|string|email|max:255|unique:users,email',
            'nickname' => 'required|string|max:20|unique:users,nickname',
            'password' => 'required|string|min:3', // Mínimo de 3 caracteres conforme G1
        ]);

        $admin = User::create([
            'name'           => $validated['name'],
            'email'          => $validated['email'],
            'nickname'       => $validated['nickname'],
            'password'       => Hash::make($validated['password']),
            'type'           => 'A', // Forçado como Administrator
            'coins_balance'  => 0,   // Admins não podem ter moedas
            'blocked'        => 0,
        ]);

        return new UserResource($admin);
    }

    /**
     * G5: Bloquear ou desbloquear um jogador.
     * Interrompe o acesso imediato via middleware 'not_blocked'.
     */
    public function toggleBlock(User $user)
    {
        // Requisito G5: Administradores só bloqueiam jogadores, não outros admins.
        if ($user->type === 'A') {
            return response()->json([
                'message' => 'Não é permitido bloquear ou desbloquear contas de administradores.'
            ], 403);
        }

        $user->blocked = !$user->blocked;
        $user->save();

        $status = $user->blocked ? 'bloqueado' : 'desbloqueado';

        return response()->json([
            'message' => "O jogador {$user->nickname} foi {$status} com sucesso.",
            'user'    => new UserResource($user)
        ]);
    }

    /**
     * G5: Remover conta de utilizador (exceto a própria).
     * Aplica Soft-Delete se houver atividade prévia para preservar integridade.
     */
    public function destroy(Request $request, User $user)
    {
        // Administradores não podem remover as suas próprias contas.
        if ($request->user()->id === $user->id) {
            return response()->json([
                'message' => 'Um administrador não pode remover a sua própria conta.'
            ], 403);
        }

        // Requisito G1/G5: Se tiver transações ou jogos multiplayer, usar soft-delete.
        $hasActivity = $user->coinTransactions()->exists() ||
                       $user->gamesAsPlayer1()->exists() ||
                       $user->gamesAsPlayer2()->exists();

        if ($hasActivity) {
            $user->delete(); // Soft-delete (preserva registos na BD)
            return response()->json(['message' => 'Conta de jogador removida logicamente (soft-delete) para preservar o histórico.']);
        }

        // Se não houver atividade, pode ser removido permanentemente.
        $user->forceDelete();
        return response()->json(['message' => 'Conta removida permanentemente da plataforma.']);
    }
}
