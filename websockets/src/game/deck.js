/**
 * Definição das regras base do baralho de Bisca (40 cartas).
 */

// Mapeamento para os nomes dos ficheiros de imagem (ex: c1.png, p11.png)
const SUIT_MAP = {
    "Copas": "c",
    "Ouros": "o",
    "Espadas": "e",
    "Paus": "p"
};

const RANK_MAP = {
    "A": "1",
    "7": "7",
    "K": "13",
    "J": "11",
    "Q": "12",
    "6": "6",
    "5": "5",
    "4": "4",
    "3": "3",
    "2": "2"
};

export const SUITS = ["Copas", "Ouros", "Espadas", "Paus"];

/**
 * Hierarquia oficial de poder (índice maior = ganha vaza):
 * 2, 3, 4, 5, 6, Q, J, K, 7, A
 */
export const RANKS = ["2", "3", "4", "5", "6", "Q", "J", "K", "7", "A"];

/**
 * Valor em pontos de cada carta para a contagem final (total 120 pontos)
 */
export const VALUES = {
    "A": 11,
    "7": 10,
    "K": 4,
    "J": 3,
    "Q": 2
};

/**
 * Cria um novo baralho de 40 cartas com IDs compatíveis com o frontend.
 */
export const createDeck = () => {
    const deck = [];
    
    SUITS.forEach(suit => {
        RANKS.forEach(rank => {
            const suitCode = SUIT_MAP[suit];
            const rankCode = RANK_MAP[rank];
            const cardCode = `${suitCode}${rankCode}`;

            deck.push({
                id: cardCode,       // Ex: 'c1'
                code: cardCode,     // Ex: 'c1'
                rank: rank,         // Ex: 'A'
                suit: suit,         // Ex: 'Copas'
                value: VALUES[rank] || 0,
                power: RANKS.indexOf(rank) // O peso da carta na hierarquia
            });
        });
    });
    
    return deck;
};

/**
 * Baralha as cartas usando o algoritmo Fisher-Yates.
 */
export const shuffleDeck = (deck) => {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
};

/**
 * Retorna o peso de uma carta para comparação de vazas.
 */
export const getCardPower = (rank) => {
    const power = RANKS.indexOf(String(rank));
    return power === -1 ? 0 : power;
};