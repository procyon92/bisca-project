// websockets/gameEngine.js

// Estado dos jogos em memória
const games = new Map();

const SUITS = ['Copas', 'Ouros', 'Espadas', 'Paus'];
// Ranks da Bisca: A=11, 7=10, K=4, J=3, Q=2, Resto=0
const RANKS = ['A', '7', 'K', 'J', 'Q', '6', '5', '4', '3', '2'];
const VALUES = { 'A': 11, '7': 10, 'K': 4, 'J': 3, 'Q': 2, '6': 0, '5': 0, '4': 0, '3': 0, '2': 0 };

// Cria um baralho novo de 40 cartas
const createDeck = () => {
    let deck = [];
    for (let suit of SUITS) {
        for (let rank of RANKS) {
            deck.push({
                rank: rank,
                suit: suit,
                value: VALUES[rank],
                id: `${rank}-${suit}` // ID único para o v-for do Vue
            });
        }
    }
    return deck;
};

// Algoritmo de Shuffle (Fisher-Yates)
const shuffleDeck = (deck) => {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
};

export const initGame = (gameId, player1Id, player2Id) => {
    const deck = shuffleDeck(createDeck());

    // 1. Dar 3 cartas a cada um
    const player1Hand = deck.splice(0, 3);
    const player2Hand = deck.splice(0, 3);

    // 2. Definir Trunfo (a próxima carta do baralho)
    // Na bisca, a carta de trunfo vai para o fundo do baralho, mas fica visível
    const trumpCard = deck[0]; 
    // Movemos a carta de trunfo para a última posição do array (fundo do baralho)
    deck.push(deck.shift()); 

    const gameState = {
        id: gameId,
        status: 'Playing',
        player1_user_id: player1Id,
        player2_user_id: player2Id,
        
        deck: deck,
        trumpCard: trumpCard,
        trumpSuit: trumpCard.suit,
        
        player1Hand: player1Hand,
        player2Hand: player2Hand,
        
        table: [], // Cartas jogadas na mesa
        
        player1Score: 0,
        player2Score: 0,
        
        currentTurn: player1Id, // O Player 1 começa (podes mudar para random)
    };

    // Guardar em memória
    games.set(gameId, gameState);
    
    return gameState;
};

export const getGame = (gameId) => games.get(gameId);

export const removeGame = (gameId) => games.delete(gameId);