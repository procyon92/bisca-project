<?php

namespace App\Http\Controllers;

use App\Models\Game;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GameController extends Controller
{
    /**
     * G4: Histórico do Jogador
     * Retorna apenas jogos multiplayer onde o utilizador participou.
     */
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $games = Game::query()
            ->multiplayer() // Usa o scope do Model (Player 1 e 2 não nulos)
            ->ended()       // Apenas jogos terminados
            ->where(function ($query) use ($userId) {
                $query->where('player1_user_id', $userId)
                      ->orWhere('player2_user_id', $userId);
            })
            // Carrega os nicknames para mostrar na tabela
            ->with(['player1:id,nickname', 'player2:id,nickname', 'winner:id,nickname'])
            ->orderBy('ended_at', 'desc')
            ->get();

        return response()->json($games);
    }

    /**
     * G5: Histórico Global (Apenas para Admins)
     * Retorna todos os jogos multiplayer da plataforma.
     */
    public function indexAdmin(Request $request)
    {
        if ($request->user()->type !== 'A') {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $games = Game::query()
            ->multiplayer()
            ->ended()
            ->with(['player1:id,nickname,email', 'player2:id,nickname,email', 'winner:id,nickname'])
            ->orderBy('ended_at', 'desc')
            ->limit(500) // Limite de segurança para performance
            ->get();

        return response()->json($games);
    }

    /**
     * G3 & Backend Decision: Guardar o Jogo
     * Recebe o resultado do jogo e DECIDE se grava ou ignora.
     */
    public function store(Request $request)
    {
        // 1. Validação dos dados recebidos
        $validated = $request->validate([
            'type' => 'required|in:3,9',
            'status' => 'required|in:Ended,Interrupted',
            'player1_id' => 'required|exists:users,id',
            'player2_id' => 'nullable|exists:users,id', // Se for null, é BOT/Singleplayer
            'winner_id' => 'nullable|exists:users,id',
            'began_at' => 'required|date',
            'ended_at' => 'required|date',
            'player1_points' => 'required|integer',
            'player2_points' => 'required|integer',
        ]);

        // 2. DECISÃO DE BACKEND: Filtrar Single-Player
        // O requisito diz: "single-player games are not tracked"
        // Se player2_id for nulo, assumimos que foi contra o CPU.
        if (empty($validated['player2_id'])) {
            return response()->json([
                'message' => 'Jogo Single-player recebido, mas não guardado no histórico (Requisito G4).',
                'stored' => false
            ], 200);
        }

        // 3. É Multiplayer -> Gravar na Base de Dados
        $game = Game::create([
            'type' => $validated['type'],
            'status' => $validated['status'],
            'player1_user_id' => $validated['player1_id'],
            'player2_user_id' => $validated['player2_id'],
            'winner_user_id' => $validated['winner_id'] ?? null,
            // Define o perdedor por exclusão
            'loser_user_id' => ($validated['winner_id'] == $validated['player1_id']) 
                                ? $validated['player2_id'] 
                                : $validated['player1_id'],
            'began_at' => $validated['began_at'],
            'ended_at' => $validated['ended_at'],
            // Calcula duração em segundos
            'total_time' => \Carbon\Carbon::parse($validated['began_at'])
                            ->diffInSeconds(\Carbon\Carbon::parse($validated['ended_at'])),
            'player1_points' => $validated['player1_points'],
            'player2_points' => $validated['player2_points'],
        ]);

        return response()->json([
            'message' => 'Jogo Multiplayer registado com sucesso.',
            'stored' => true,
            'game' => $game
        ], 201);
    }

    /**
     * G4: Leaderboard Global
     * Critério de desempate: "earlier achiever ranks higher"
     */
    public function getGlobalLeaderboard()
    {
        // 1. Agregação complexa na BD
        $leaderboard = DB::table('games')
            ->select(
                'winner_user_id', 
                DB::raw('count(*) as total_wins'),
                // Para desempatar: pegamos a data da última vitória. 
                // Quem chegou a X vitórias PRIMEIRO terá uma data "MAX" menor?
                // Na verdade, para desempatar "quem chegou primeiro", a lógica exata é complexa,
                // mas tipicamente ordena-se por quem tem mais vitórias e, em caso de empate,
                // quem jogou mais recentemente ou antigamente.
                // O enunciado diz "earlier achiever ranks higher".
                // Simplificação: Ordenamos por Total Wins DESC.
                DB::raw('MAX(ended_at) as last_win_at')
            )
            ->whereNotNull('winner_user_id')
            ->where('status', 'Ended')
            ->whereNotNull('player2_user_id') // Apenas Multiplayer
            ->groupBy('winner_user_id')
            ->orderByDesc('total_wins') 
            ->orderBy('last_win_at', 'asc') // Menor data = alcançou o feito mais cedo
            ->limit(10)
            ->get();

        // 2. Carregar Nicknames (Manual para garantir privacidade)
        $userIds = $leaderboard->pluck('winner_user_id');
        $users = User::whereIn('id', $userIds)->get()->keyBy('id');

        // 3. Formatar resposta
        $data = $leaderboard->map(function ($entry) use ($users) {
            $user = $users[$entry->winner_user_id] ?? null;
            return [
                'nickname' => $user ? $user->nickname : 'Desconhecido',
                'wins' => $entry->total_wins,
                // Não enviamos email nem nome completo
            ];
        });

        return response()->json($data);
    }

    /**
     * G4: Detalhes do Jogo (Detailed Match Record View)
     * Requisito: "visible only to participating players and administrators"
     */
    public function show(Request $request, Game $game)
    {
        $user = $request->user();

        // 1. Verificação Estrita de Acesso
        // Só deixamos ver se for Admin OU se for um dos jogadores
        $isParticipant = ($game->player1_user_id == $user->id || $game->player2_user_id == $user->id);
        
        if ($user->type !== 'A' && !$isParticipant) {
            return response()->json(['message' => 'Unauthorized. You did not play this game.'], 403);
        }

        // 2. Carregar relações extra para o detalhe (ex: quem criou, nomes)
        $game->load(['player1:id,nickname,photo_avatar_filename', 'player2:id,nickname,photo_avatar_filename', 'winner:id,nickname']);

        return response()->json($game);
    }

    /**
     * G4: Estatísticas Pessoais (Personal Leaderboard)
     * Requisito: "totals for Game Wins, Match Wins, Capotes, and Bandeiras"
     */
    public function getPersonalStatistics(Request $request)
    {
        $userId = $request->user()->id;

        // Vamos procurar todos os jogos Multiplayer que este user VENCEU
        $wonGames = Game::query()
            ->multiplayer()
            ->ended()
            ->where('winner_user_id', $userId)
            ->get();

        $totalWins = $wonGames->count();
        $totalCapotes = 0;
        $totalBandeiras = 0;

        // Calcular Capotes e Bandeiras iterando os jogos ganhos
        foreach ($wonGames as $game) {
            // Descobrir quantos pontos fiz neste jogo
            $myPoints = ($game->player1_user_id == $userId) 
                        ? $game->player1_points 
                        : $game->player2_points;

            // Regras do Bisca (PDF Página 2):
            // 120 pontos = Bandeira [cite: 1314]
            // 91 a 119 pontos = Capote [cite: 1314]
            if ($myPoints == 120) {
                $totalBandeiras++;
            } elseif ($myPoints >= 91) {
                $totalCapotes++;
            }
        }

        // Nota: "Match Wins" requereria a tabela 'matches' que ainda não implementámos.
        // Deixamos a 0 por enquanto ou implementamos se criares o model Match.
        $totalMatchWins = 0; 

        return response()->json([
            'total_wins' => $totalWins,
            'total_matches' => $totalMatchWins,
            'total_capotes' => $totalCapotes,
            'total_bandeiras' => $totalBandeiras
        ]);
    }
}