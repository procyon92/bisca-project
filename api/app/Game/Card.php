<?php

namespace App\Game;

use InvalidArgumentException;

class Card
{
    // Constantes públicas para serem usadas em todo o projeto
    public const SUITS = ['Copas', 'Ouros', 'Paus', 'Espadas'];
    public const RANKS = ['A', '7', 'K', 'J', 'Q', '6', '5', '4', '3', '2'];

    public string $suit;
    public string $rank;
    public int $points;
    public int $value; // Hierarquia para ganhar a vaza (A=10, 7=9... 2=1)

    public function __construct(string $suit, string $rank)
    {
        // Validação defensiva: impede criação de cartas inválidas
        if (!in_array($suit, self::SUITS)) {
            throw new InvalidArgumentException("Naipe inválido: $suit");
        }
        if (!in_array($rank, self::RANKS)) {
            throw new InvalidArgumentException("Rank inválido: $rank");
        }

        $this->suit = $suit;
        $this->rank = $rank;
        $this->points = $this->getPoints($rank);
        $this->value = $this->getValue($rank);
    }

    /**
     * Calcula os pontos da carta na Bisca (Total do baralho = 120)
     */
    private function getPoints(string $rank): int
    {
        return match ($rank) {
            'A' => 11,
            '7' => 10,
            'K' => 4,
            'J' => 3,
            'Q' => 2,
            default => 0,
        };
    }

    /**
     * Define a força da carta para ganhar vazas do mesmo naipe.
     * Ordem: A > 7 > K > J > Q > 6 > 5 > 4 > 3 > 2
     */
    private function getValue(string $rank): int
    {
        return match ($rank) {
            'A' => 10,
            '7' => 9,
            'K' => 8,
            'J' => 7,
            'Q' => 6,
            '6' => 5,
            '5' => 4,
            '4' => 3,
            '3' => 2,
            '2' => 1,
            default => 0,
        };
    }

    /**
     * Converte o objeto para array (útil para guardar em JSON na BD)
     */
    public function toArray(): array
    {
        return [
            'suit' => $this->suit,
            'rank' => $this->rank,
            'points' => $this->points,
            'value' => $this->value,
        ];
    }
}
