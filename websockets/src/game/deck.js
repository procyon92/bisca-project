/**
 * Definição das regras base do baralho de Bisca.
 * O baralho tem 40 cartas (sem 8, 9, 10).
 */

const SUITS = ["Copas", "Ouros", "Espadas", "Paus"];

// Ranks ordenados por poder (do mais fraco para o mais forte).
// Ordem de Poder: 2, 3, 4, 5, 6, Q, J, K, 7, A
// Nota: Valete (J) vale 3 pts e Dama (Q) vale 2 pts, logo J > Q em poder.
const RANKS = ["2", "3", "4", "5", "6", "Q", "J", "K", "7", "A"];

// Valores em pontos de cada carta 
const VALUES = {
  A: 11,
  "7": 10,
  K: 4,
  J: 3,
  Q: 2,
};

/**
 * Cria um novo baralho de 40 cartas ordenado.
 * @returns {Array} Array de objetos de cartas.
 */
export const createDeck = () => {
  let deck = [];
  for (let suit of SUITS) {
    for (let rank of RANKS) {
      deck.push({
        rank,
        suit,
        value: VALUES[rank] || 0, // Cartas 2-6 valem 0 pontos 
        id: `${rank}-${suit}`,    // ID único para uso no frontend (v-for keys)
      });
    }
  }
  return deck;
};

/**
 * Baralha o array de cartas usando o algoritmo Fisher-Yates.
 * @param {Array} deck - O baralho a baralhar.
 * @returns {Array} O baralho baralhado.
 */
export const shuffleDeck = (deck) => {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};

/**
 * Retorna o valor numérico de poder da carta para comparações.
 * Quanto maior o índice, mais forte a carta.
 * @param {String} rank - O rank da carta (ex: "A", "7", "K").
 * @returns {Number} Índice de poder.
 */
export const getCardPower = (rank) => RANKS.indexOf(rank);