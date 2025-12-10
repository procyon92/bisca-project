<?php

namespace App\Game;

class Deck
{
    /** @var Card[] */
    private array $cards = [];

    public function __construct()
    {
        // Usa as definições da classe Card para evitar duplicar regras
        foreach (Card::SUITS as $suit) {
            foreach (Card::RANKS as $rank) {
                $this->cards[] = new Card($suit, $rank);
            }
        }

        shuffle($this->cards);
    }

    /**
     * Retira a carta do "topo" do baralho (fim do array).
     */
    public function draw(): ?Card
    {
        return array_pop($this->cards);
    }

    /**
     * Devolve quantas cartas sobram no baralho.
     */
    public function count(): int
    {
        return count($this->cards);
    }

    /**
     * Define o trunfo.
     * Logicamente, o trunfo fica no "fundo" do baralho e é a última carta a ser biscada.
     * Como usamos array_pop para tirar do topo (fim), o fundo é o início (índice 0).
     */
    public function setTrump(Card $trumpCard): void
    {
        array_unshift($this->cards, $trumpCard);
    }
}
