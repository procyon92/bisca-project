<?php

namespace App\Services;

use App\Models\Game;
use App\Game\Deck;
use App\Game\Card;
use App\Game\GameEngine;
use Exception;

class GameService
{
    protected GameEngine $engine;

    public function __construct(GameEngine $engine)
    {
        $this->engine = $engine;
    }

    /**
     * Inicia o jogo, distribui cartas e define o estado inicial.
     * [cite_start]Suporta variantes Bisca de 3 e Bisca de 9[cite: 13].
     */
    public function initializeGame(Game $game): Game
    {
        $deck = new Deck();
        $trumpCard = $deck->draw();
        $deck->setTrump($trumpCard);

        // Define quantas cartas distribuir com base no tipo de jogo
        $cardsToDeal = ($game->type == '3') ? 3 : 9;

        $player1Hand = [];
        $player2Hand = [];

        for ($i = 0; $i < $cardsToDeal; $i++) {
            $player1Hand[] = $deck->draw();
            $player2Hand[] = $deck->draw();
        }

        // Serializamos o objeto Deck para manter o seu estado interno (pilha de cartas)
        // As mãos e outras estruturas guardamos como arrays simples (Card->toArray implícito ao salvar JSON)
        $game->custom = [
            'deck' => serialize($deck),
            'trump' => $trumpCard->toArray(),
            'player1_hand' => array_map(fn($c) => $c->toArray(), $player1Hand),
            'player2_hand' => array_map(fn($c) => $c->toArray(), $player2Hand),
            'table' => [],
            'player1_pile' => [],
            'player2_pile' => [],
            'current_turn' => $game->player1_user_id, // Por simplificação, o criador começa
        ];

        $game->status = 'Playing';
        $game->save();

        return $game;
    }

    /**
     * Processa uma jogada de um utilizador.
     * Valida turno, posse da carta e regras (assistir).
     */
    public function playCard(Game $game, int $userId, array $cardData): Game
    {
        $state = $game->custom;

        // 1. Verificar Turno
        if ($state['current_turn'] != $userId) {
            throw new Exception("Não é a tua vez!");
        }

        // 2. Identificar Mão do Jogador
        $isP1 = ($userId == $game->player1_user_id);
        $handKey = $isP1 ? 'player1_hand' : 'player2_hand';
        $hand = $state[$handKey];

        // 3. Encontrar a carta na mão (e garantir que existe)
        $cardIndex = -1;
        $cardArray = null;

        foreach ($hand as $index => $c) {
            // $c é um array aqui (vindo do JSON)
            if ($c['suit'] === $cardData['suit'] && $c['rank'] === $cardData['rank']) {
                $cardIndex = $index;
                $cardArray = $c;
                break;
            }
        }

        if ($cardIndex === -1) {
            throw new Exception("Não tens essa carta na mão!");
        }

        // 4. Validar Regras via GameEngine
        // Re-hidratar objetos para o Motor
        $cardToPlay = new Card($cardArray['suit'], $cardArray['rank']);
        $leadCard = null;
        if (count($state['table']) > 0) {
            $leadData = $state['table'][0]['card'];
            $leadCard = new Card($leadData['suit'], $leadData['rank']);
        }

        $deckObj = unserialize($state['deck']);
        $deckIsEmpty = $deckObj->count() === 0;

        // Nota: O engine->isValidMove espera arrays ou objetos na mão, o nosso engine suporta arrays.
        if (!$this->engine->isValidMove($cardToPlay, $hand, $leadCard, $deckIsEmpty)) {
             throw new Exception("Jogada inválida! Tens de assistir ao naipe.");
        }

        // 5. Executar Jogada
        // Remover da mão
        unset($state[$handKey][$cardIndex]);
        $state[$handKey] = array_values($state[$handKey]); // Re-indexar array

        // Adicionar à mesa
        $state['table'][] = [
            'card' => $cardArray,
            'played_by' => $userId
        ];

        // 6. Verificar Estado da Vaza
        if (count($state['table']) === 2) {
            $this->resolveTrick($state, $game);
        } else {
            // Trocar turno
            $state['current_turn'] = $isP1 ? $game->player2_user_id : $game->player1_user_id;
        }

        // Guardar alterações
        $game->custom = $state;

        // Se o jogo acabou (definido em resolveTrick), salvar estado final
        if (isset($state['game_ended']) && $state['game_ended'] === true) {
            $game->status = 'Ended';
            $game->ended_at = now();
        }

        $game->save();

        return $game;
    }

    /**
     * Resolve a vaza, atribui cartas ganhas e verifica fim de jogo.
     */
    private function resolveTrick(array &$state, Game $game): void
    {
        // Recuperar cartas da mesa (Arrays)
        $c1Data = $state['table'][0]['card'];
        $c2Data = $state['table'][1]['card'];

        // Hidratar objetos para comparação
        $c1 = new Card($c1Data['suit'], $c1Data['rank']);
        $c2 = new Card($c2Data['suit'], $c2Data['rank']);
        $trumpSuit = $state['trump']['suit'];

        // Determinar Vencedor
        $winnerIndex = $this->engine->determineTrickWinner($c1, $c2, $trumpSuit);
        $winnerId = $state['table'][$winnerIndex]['played_by'];

        // Mover cartas para o monte do vencedor
        $pileKey = ($winnerId == $game->player1_user_id) ? 'player1_pile' : 'player2_pile';
        $state[$pileKey][] = $c1Data;
        $state[$pileKey][] = $c2Data;

        // Limpar mesa e definir turno
        $state['table'] = [];
        $state['current_turn'] = $winnerId;

        // --- Fase de Comprar Cartas (Se existirem) ---
        $deckObj = unserialize($state['deck']);

        if ($deckObj->count() > 0) {
            // Vencedor compra primeiro 
            $card1 = $deckObj->draw();
            $card2 = $deckObj->draw(); // Perdedor compra segundo

            if ($winnerId == $game->player1_user_id) {
                if ($card1) $state['player1_hand'][] = $card1->toArray();
                if ($card2) $state['player2_hand'][] = $card2->toArray();
            } else {
                if ($card1) $state['player2_hand'][] = $card1->toArray();
                if ($card2) $state['player1_hand'][] = $card2->toArray();
            }

            $state['deck'] = serialize($deckObj);
        }

        // --- Verificar Fim de Jogo ---
        // O jogo acaba quando não há cartas no baralho nem nas mãos
        if ($deckObj->count() === 0 && empty($state['player1_hand']) && empty($state['player2_hand'])) {
            $this->endGame($state, $game);
        }
    }

    /**
     * Calcula pontuações finais e atualiza o Modelo Game.
     */
    private function endGame(array &$state, Game $game): void
    {
        $p1Score = $this->engine->calculateScore($state['player1_pile']);
        $p2Score = $this->engine->calculateScore($state['player2_pile']);

        $game->player1_points = $p1Score;
        $game->player2_points = $p2Score;

        // Determinar vencedor oficial
        if ($p1Score > $p2Score) {
            $game->winner_user_id = $game->player1_user_id;
            $game->loser_user_id = $game->player2_user_id;
            $result = $this->engine->calculateGameResult($p1Score, $p2Score);
        } elseif ($p2Score > $p1Score) {
            $game->winner_user_id = $game->player2_user_id;
            $game->loser_user_id = $game->player1_user_id;
            $result = $this->engine->calculateGameResult($p2Score, $p1Score);
        } else {
            // Empate
            $game->is_draw = true;
            $game->winner_user_id = null;
            $game->loser_user_id = null;
        }

        // Flag interna para saber que acabou
        $state['game_ended'] = true;
    }
}
