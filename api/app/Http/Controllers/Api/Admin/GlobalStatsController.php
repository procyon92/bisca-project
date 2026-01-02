<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Game;
use App\Models\CoinPurchase;

class GlobalStatsController extends Controller
{
    public function summary()
    {
        return response()->json([
            'total_players' => User::where('type', 'P')->count(),
            'total_multiplayer_games' => Game::whereNotNull('player2_user_id')->count(),
            'total_revenue_coins' => (int) (CoinPurchase::sum('euros') * 10),
            'active_games' => Game::whereIn('status', ['PL', 'Playing'])->count(),
        ]);
    }

    public function index(Request $request)
    {
        if ($request->user()->type !== 'A') {
            return response()->json(['message' => 'Acesso negado.'], 403);
        }

        return response()->json([
            'summary' => $this->getSummaryStats(),
            'charts' => [
                'purchases_by_day' => $this->getPurchasesTimeSeries(),
                'games_by_variant' => $this->getGamesByVariant(),
                'user_registrations' => $this->getRegistrationStats()
            ]
        ]);
    }

    private function getSummaryStats()
    {
        return [
            'total_players' => User::where('type', 'P')->count(),
            'total_multiplayer_games' => Game::whereNotNull('player2_user_id')->count(),
            'total_revenue_coins' => (int) (CoinPurchase::sum('euros') * 10),
            'active_games' => Game::whereIn('status', ['PL', 'Playing'])->count(),
        ];
    }

    private function getPurchasesTimeSeries()
    {
        return CoinPurchase::select(
            DB::raw('DATE(purchase_datetime) as date'),
            DB::raw('SUM(euros) as total_euros'),
            DB::raw('COUNT(*) as transactions_count')
        )
            ->where('purchase_datetime', '>=', now()->subDays(30))
            ->groupBy('date')
            ->orderBy('date')
            ->get();
    }

    private function getGamesByVariant()
    {
        return Game::select('type', DB::raw('count(*) as count'))
            ->whereNotNull('player2_user_id')
            ->groupBy('type')
            ->get();
    }

    /**
     * G6: Crescimento de utilizadores compatível com MySQL e SQLite.
     */
    private function getRegistrationStats()
    {
        // Deteta o driver da base de dados para usar a função de data correta
        $driver = DB::connection()->getDriverName();
        $format = $driver === 'sqlite' ? "strftime('%Y-%m', created_at)" : "DATE_FORMAT(created_at, '%Y-%m')";

        return User::select(
            DB::raw("$format as month"),
            DB::raw('count(*) as count')
        )
            ->where('type', 'P')
            ->where('created_at', '>=', now()->subMonths(6))
            ->groupBy('month')
            ->orderBy('month')
            ->get();
    }
}