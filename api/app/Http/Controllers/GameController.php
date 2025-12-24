<?php

namespace App\Http\Controllers;

use App\Models\Game;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Http\Resources\GameResource;
use Carbon\Carbon;
use App\Services\GameTransactionService; //

class GameController extends Controller
{
    /**
     * G4: Histórico do Jogador
     * Retorna apenas jogos multiplayer onde o utilizador participou.
     * GET /api/games/history
     */
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $games = Game::where(function ($query) use ($userId) {
            $query->where('player1_user_id', $userId)
                ->orWhere('player2_user_id', $userId);
        })
            ->whereNotNull('player2_user_id') // Garante que é multiplayer
            ->whereIn('status', ['Ended', 'E', 'I']) // Jogos terminados
            ->orderBy('ended_at', 'desc')
            ->paginate(10);

        return GameResource::collection($games);
    }

    /**
     * G5: Histórico Global (Apenas para Admins)
     * Retorna todos os jogos multiplayer da plataforma.
     * GET /api/admin/games/history
     */
    public function indexAdmin(Request $request)
    {
        if ($request->user()->type !== 'A') {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $games = Game::whereNotNull('player2_user_id')
            ->whereIn('status', ['Ended', 'E', 'I'])
            ->orderBy('ended_at', 'desc')
            ->paginate(15);

        return GameResource::collection($games);
    }

    /**
     * 🔥 NOVO: LOBBY
     * Retorna apenas os jogos pendentes para aparecerem na lista do Lobby.
     * GET /api/games/lobby
     */
    public function lobby()
    {
        $games = Game::where('status', 'PE') // Apenas jogos pendentes
            ->whereNull('player2_user_id')   // Garante que a vaga está livre
            ->with('player1')                // Traz o nome de quem criou
            ->orderBy('created_at', 'desc')
            ->get();

        return GameResource::collection($games);
    }

    /**
     * CRIAR JOGO (LOBBY)
     * Chamado quando clicas em "Criar Sala". Cria em estado "Pending".
     * POST /api/games
     */
    public function store(Request $request)
    {
        // 1. Validar apenas o tipo de jogo
        $validated = $request->validate([
            'type' => 'required|in:3,9',
        ]);

        // 2. Definir estado inicial para o Lobby
        $game = Game::create([
            'type' => $validated['type'],
            'status' => 'PE', // Pending
            'player1_user_id' => $request->user()->id,
            'began_at' => now(),
            'player1_points' => 0,
            'player2_points' => 0
        ]);

        // Carrega a relação para o frontend saber quem criou
        $game->load('player1');

        return new GameResource($game);
    }

    /**
     * DETALHES DO JOGO
     * GET /api/games/{id}
     */
    public function show(Request $request, Game $game)
    {
        $user = $request->user();

        // Só deixa ver se for Admin ou Participante
        $isParticipant = ($game->player1_user_id == $user->id || $game->player2_user_id == $user->id);

        if ($user->type !== 'A' && !$isParticipant) {
            return response()->json(['message' => 'Unauthorized. You did not play this game.'], 403);
        }

        return new GameResource($game);
    }

    public function destroy(Game $game)
    {
        // Verifica se o jogo pode ser apagado (ex: apenas se estiver pendente)
        if ($game->status == 'Pending' || $game->status == 'PE') {
            $game->delete(); // Soft delete se usares SoftDeletes trait, ou hard delete
            return response()->json(['message' => 'Jogo apagado']);
        }

        return response()->json(['message' => 'Não podes apagar este jogo'], 403);
    }

    /**
     * ATUALIZAR JOGO (FIM DE JOGO / JOIN)
     * Recebe o resultado final e fecha o jogo.
     * PUT /api/games/{id}
     */
    public function update(Request $request, Game $game)
    {
        // 1. Validar dados (permitir update parcial)
        $validated = $request->validate([
            'status' => 'nullable|in:E,I,Ended,Interrupted,PL,Playing',
            'player2_user_id' => 'nullable|exists:users,id', // Para quando o P2 entra
            'winner_user_id' => 'nullable|exists:users,id',
            'player1_points' => 'nullable|integer',
            'player2_points' => 'nullable|integer',
            'ended_at' => 'nullable|date',
        ]);

        // 2. Normalizar Status
        if (isset($validated['status'])) {
            if ($validated['status'] === 'Ended') $validated['status'] = 'E';
            if ($validated['status'] === 'Interrupted') $validated['status'] = 'I';
            if ($validated['status'] === 'Playing') $validated['status'] = 'PL';
        }

        // 3. Lógica de Fim de Jogo (Se houver vencedor)
        $loserId = null;
        if (!empty($validated['winner_user_id'])) {
            $loserId = ($validated['winner_user_id'] == $game->player1_user_id)
                ? $game->player2_user_id
                : $game->player1_user_id;

            // 🔥 NOVO: Atribuir Moedas ao Vencedor
            // Só atribuímos moedas se o jogo estiver a terminar agora (não atualizações repetidas)
            if ($game->status !== 'E' && ($validated['status'] ?? '') === 'E') {
                $winner = User::find($validated['winner_user_id']);

                if ($winner) {
                    $points = 0;
                    if ($winner->id == $game->player1_user_id) $points = $validated['player1_points'] ?? 0;
                    else $points = $validated['player2_points'] ?? 0;

                    // Chama o serviço para dar moedas
                    GameTransactionService::creditWin($winner, $points, $game->id);
                }
            }
        }

        // 4. Calcular Tempo Total (apenas se estiver a terminar)
        $totalTime = $game->total_time;
        // Se a data de fim for enviada, usa-a. Se não, usa "agora" se o status for E
        $endDate = $validated['ended_at'] ?? (($validated['status'] ?? '') === 'E' ? now() : null);

        if ($endDate && $game->began_at) {
            $totalTime = Carbon::parse($game->began_at)->diffInSeconds(Carbon::parse($endDate));
        }

        // 5. Atualizar BD
        $game->update(array_filter([
            'status' => $validated['status'] ?? $game->status,
            'player2_user_id' => $validated['player2_user_id'] ?? $game->player2_user_id,
            'winner_user_id' => $validated['winner_user_id'] ?? $game->winner_user_id,
            'loser_user_id' => $loserId ?? $game->loser_user_id,
            'player1_points' => $validated['player1_points'] ?? $game->player1_points,
            'player2_points' => $validated['player2_points'] ?? $game->player2_points,
            'ended_at' => $endDate ?? $game->ended_at,
            'total_time' => $totalTime,
        ], fn($value) => !is_null($value)));

        return new GameResource($game);
    }

    /**
     * G4: Leaderboard Global
     * GET /api/leaderboard/global
     */
    public function getGlobalLeaderboard()
    {
        $leaderboard = DB::table('games')
            ->select(
                'winner_user_id',
                DB::raw('count(*) as total_wins'),
                DB::raw('MAX(ended_at) as last_win_at')
            )
            ->whereNotNull('winner_user_id')
            ->whereIn('status', ['E', 'Ended'])
            ->whereNotNull('player2_user_id') // Apenas Multiplayer
            ->groupBy('winner_user_id')
            ->orderByDesc('total_wins')
            ->orderBy('last_win_at', 'asc')
            ->limit(10)
            ->get();

        // Carregar Nicknames
        $userIds = $leaderboard->pluck('winner_user_id');
        $users = User::whereIn('id', $userIds)->get()->keyBy('id');

        $data = $leaderboard->map(function ($entry) use ($users) {
            $user = $users[$entry->winner_user_id] ?? null;
            return [
                'nickname' => $user ? $user->nickname : 'Desconhecido',
                'wins' => $entry->total_wins,
            ];
        });

        return response()->json($data);
    }

    /**
     * G4: Estatísticas Pessoais
     * GET /api/statistics/personal
     */
    public function getPersonalStatistics(Request $request)
    {
        $userId = $request->user()->id;

        // Jogos Ganhos Multiplayer
        $wonGames = Game::where('winner_user_id', $userId)
            ->whereNotNull('player2_user_id')
            ->whereIn('status', ['E', 'Ended'])
            ->get();

        $totalWins = $wonGames->count();
        $totalCapotes = 0;
        $totalBandeiras = 0;

        foreach ($wonGames as $game) {
            $myPoints = ($game->player1_user_id == $userId)
                ? $game->player1_points
                : $game->player2_points;

            if ($myPoints == 120) {
                $totalBandeiras++;
            } elseif ($myPoints >= 91) {
                $totalCapotes++;
            }
        }

        $totalGames = Game::where(function ($q) use ($userId) {
            $q->where('player1_user_id', $userId)->orWhere('player2_user_id', $userId);
        })->whereNotNull('player2_user_id')->count();

        return response()->json([
            'total_games' => $totalGames,
            'total_wins' => $totalWins,
            'total_capotes' => $totalCapotes,
            'total_bandeiras' => $totalBandeiras
        ]);
    }
}
