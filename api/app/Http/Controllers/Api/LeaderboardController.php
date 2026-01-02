<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LeaderboardController extends Controller
{
    /**
     * G4/G6: Retorna o Top 10 de jogadores.
     * Route: GET /api/leaderboard?type=wins|matches|capotes|bandeiras|coins&variant=all|3|9
     */
    public function index(Request $request)
    {
        $type = $request->query('type', 'wins');
        $variant = $request->query('variant', 'all'); // Requisito G4: segmentação por variante
        $limit = $request->query('limit', 10);

        // Validação de tipos
        if (!in_array($type, ['wins', 'matches', 'capotes', 'bandeiras', 'coins'])) {
            $type = 'wins';
        }

        return match ($type) {
            'wins' => $this->getGamesLeaderboard($limit, $variant),
            'matches' => $this->getMatchesLeaderboard($limit, $variant),
            'capotes' => $this->getSpecialWinsLeaderboard($limit, 'capote', $variant),
            'bandeiras' => $this->getSpecialWinsLeaderboard($limit, 'bandeira', $variant),
            'coins' => $this->getCoinsLeaderboard($limit), // Fortuna não depende de variante de jogo
        };
    }

    /**
     * G4/G6: Ranking por Vitórias em Jogos (Games).
     */
    private function getGamesLeaderboard($limit, $variant)
    {
        $query = DB::table('users')
            ->join('games', 'users.id', '=', 'games.winner_user_id')
            ->where('users.type', 'P')
            ->whereNull('users.deleted_at')
            ->where('games.status', "Ended")
            ->whereNotNull('games.player2_user_id');

        if ($variant !== 'all') {
            $query->where('games.type', $variant);
        }

        $data = $query->select(
            'users.nickname',
            'users.photo_avatar_filename',
            DB::raw('count(games.id) as value'),
            DB::raw('max(games.ended_at) as last_achievement')
        )
            ->groupBy('users.id', 'users.nickname', 'users.photo_avatar_filename')
            ->orderByDesc('value')
            ->orderBy('last_achievement', 'asc') // Critério G4: anterior achiever ranks higher
            ->limit($limit)
            ->get();

        return response()->json(['data' => $data]);
    }

    /**
     * G4/G6: Ranking por Vitórias em Partidas (Matches).
     */
    private function getMatchesLeaderboard($limit, $variant)
    {
        $query = DB::table('users')
            ->join('matches', 'users.id', '=', 'matches.winner_user_id')
            ->where('users.type', 'P')
            ->whereNull('users.deleted_at')
            ->where('matches.status', 'Ended');

        if ($variant !== 'all') {
            $query->where('matches.type', $variant);
        }

        $data = $query->select(
            'users.nickname',
            'users.photo_avatar_filename',
            DB::raw('count(matches.id) as value'),
            DB::raw('max(matches.ended_at) as last_achievement')
        )
            ->groupBy('users.id', 'users.nickname', 'users.photo_avatar_filename')
            ->orderByDesc('value')
            ->orderBy('last_achievement', 'asc')
            ->limit($limit)
            ->get();

        return response()->json(['data' => $data]);
    }

    /**
     * G2/G4: Ranking por Fortuna (Coins Balance).
     */
    private function getCoinsLeaderboard($limit)
    {
        $data = DB::table('users')
            ->where('type', 'P')
            ->whereNull('deleted_at')
            ->select('nickname', 'photo_avatar_filename', 'coins_balance as value')
            ->orderByDesc('coins_balance')
            ->orderBy('created_at', 'asc') // Desempate pela antiguidade da conta
            ->limit($limit)
            ->get();

        return response()->json(['data' => $data]);
    }

    /**
     * G4: Ranking para Capotes (91-119 pts) e Bandeiras (120 pts).
     */
    private function getSpecialWinsLeaderboard($limit, $specialType, $variant)
    {
        $query = DB::table('users')
            ->join('games', 'users.id', '=', 'games.winner_user_id')
            ->where('users.type', 'P')
            ->whereNull('users.deleted_at')
            ->where('games.status', 'Ended')
            ->whereNotNull('games.player2_user_id');

        if ($variant !== 'all') {
            $query->where('games.type', $variant);
        }

        // Lógica de pontuação da Bisca
        if ($specialType === 'bandeira') {
            $query->where(function ($q) {
                $q->where(DB::raw('CASE WHEN games.winner_user_id = games.player1_user_id THEN games.player1_points ELSE games.player2_points END'), '=', 120);
            });
        } else {
            $query->where(function ($q) {
                $q->where(DB::raw('CASE WHEN games.winner_user_id = games.player1_user_id THEN games.player1_points ELSE games.player2_points END'), '>=', 91)
                    ->where(DB::raw('CASE WHEN games.winner_user_id = games.player1_user_id THEN games.player1_points ELSE games.player2_points END'), '<', 120);
            });
        }

        $data = $query->select(
            'users.nickname',
            'users.photo_avatar_filename',
            DB::raw('count(games.id) as value'),
            DB::raw('max(games.ended_at) as last_achievement')
        )
            ->groupBy('users.id', 'users.nickname', 'users.photo_avatar_filename')
            ->orderByDesc('value')
            ->orderBy('last_achievement', 'asc')
            ->limit($limit)
            ->get();

        return response()->json(['data' => $data]);
    }
}
