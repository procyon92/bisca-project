<?php

namespace App\Game;

class GameEngine
{
    /**
     * Calcula a pontuação total de um monte de cartas.
     * Suporta tanto objetos Card como arrays associativos (do JSON).
     */
    public function calculateScore(array $pile): int
    {
        $score = 0;
        foreach ($pile as $card) {
            $points = is_object($card) ? $card->points : ($card['points'] ?? 0);
            $score += $points;
        }
        return $score;
    }

    /**
     * Determina quem ganhou a vaza.
     * Retorna 0 se ganhou a primeira carta jogada (c1).
     * Retorna 1 se ganhou a segunda carta jogada (c2).
     * Regras baseadas em.
     */
    public function determineTrickWinner(Card $c1, Card $c2, string $trumpSuit): int
    {
        $isTrump1 = $c1->suit === $trumpSuit;
        $isTrump2 = $c2->suit === $trumpSuit;

        // 1. Um deles é trunfo? (Trunfo ganha sempre a não-trunfo)
        if ($isTrump1 && !$isTrump2) return 0;
        if (!$isTrump1 && $isTrump2) return 1;

        // 2. São do mesmo naipe? (Ganha a carta mais alta)
        if ($c1->suit === $c2->suit) {
            return ($c1->value > $c2->value) ? 0 : 1;
        }

        // 3. Naipes diferentes e nenhum é trunfo -> ganha quem jogou primeiro (c1)
        return 0;
    }

    /**
     * Valida se a jogada é legal, especificamente a regra de "Assistir".
     * - Se o baralho existe: Não é obrigado a assistir.
     * - Se o baralho acabou: É obrigado a assistir se tiver o naipe.
     */
    public function isValidMove(Card $cardToPlay, array $hand, ?Card $leadCard, bool $deckIsEmpty): bool
    {
        // Se é o primeiro a jogar na vaza (mesa vazia), pode jogar qualquer carta
        if ($leadCard === null) return true;

        // Se o baralho ainda não acabou, pode jogar qualquer carta (sem obrigação de assistir)
        if (!$deckIsEmpty) return true;

        // --- Fase Final (Baralho vazio) ---

        // Verificar se o jogador tem alguma carta do naipe de saída (lead suit)
        $hasSuit = false;
        foreach ($hand as $c) {
            $suit = is_object($c) ? $c->suit : ($c['suit'] ?? '');
            if ($suit === $leadCard->suit) {
                $hasSuit = true;
                break;
            }
        }

        // Se tem o naipe, é OBRIGATÓRIO jogá-lo. Se jogou outro, é inválido.
        if ($hasSuit && $cardToPlay->suit !== $leadCard->suit) {
            return false;
        }

        return true;
    }

    /**
     * Calcula o resultado final do jogo (Marcas e Tipo de Vitória).
     * Baseado nas regras:
     * - 61 a 90 pontos: 1 marca (Vitória simples)
     * - 91 a 119 pontos: 2 marcas (Capote)
     * - 120 pontos: 4 marcas (Bandeira)
     * - Empate: 0 marcas
     */
    public function calculateGameResult(int $winnerPoints, int $loserPoints): array
    {
        // Empate técnico (ex: 60-60)
        if ($winnerPoints === $loserPoints) {
            return [
                'marks' => 0,
                'type' => 'Draw'
            ];
        }

        // Determinar marcas com base nos pontos do vencedor
        if ($winnerPoints === 120) {
            return ['marks' => 4, 'type' => 'Bandeira'];
        } elseif ($winnerPoints >= 91) {
            return ['marks' => 2, 'type' => 'Capote'];
        } else {
            return ['marks' => 1, 'type' => 'Normal'];
        }
    }
}
