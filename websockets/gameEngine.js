// websockets/gameEngine.js

const games = new Map();

const SUITS = ['Copas', 'Ouros', 'Espadas', 'Paus'];
const RANKS_POWER = ['2', '3', '4', '5', '6', 'Q', 'J', 'K', '7', 'A']; 
const POINTS = { 'A': 11, '7': 10, 'K': 4, 'J': 3, 'Q': 2 };

// --- FUNÇÕES AUXILIARES ---

const createDeck = () => {
    let deck = [];
    for (let suit of SUITS) {
        for (let rank of RANKS_POWER) {
            deck.push({
                rank: rank,
                suit: suit,
                value: POINTS[rank] || 0,
                id: `${rank}-${suit}`
            });
        }
    }
    return deck;
};

const shuffleDeck = (deck) => {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
};

const resolveRound = (card1, card2, trumpSuit) => {
    const power1 = RANKS_POWER.indexOf(card1.rank);
    const power2 = RANKS_POWER.indexOf(card2.rank);

    if (card2.suit === trumpSuit && card1.suit !== trumpSuit) return 2;
    if (card1.suit === trumpSuit && card2.suit !== trumpSuit) return 1;
    if (card1.suit === card2.suit) {
        return power2 > power1 ? 2 : 1;
    }
    return 1;
};

// --- API DO MOTOR ---

export const initGame = (gameId, player1Id, player2Id) => {
    const deck = shuffleDeck(createDeck());
    const player1Hand = deck.splice(0, 3);
    const player2Hand = deck.splice(0, 3);
    const trumpCard = deck[0]; 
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
        table: [],
        lastRound: null,
        player1_points: 0,
        player2_points: 0,
        currentTurn: player1Id, 
        winner: null, // Novo campo
    };

    games.set(gameId, gameState);
    return gameState;
};

export const getGame = (gameId) => games.get(gameId);
export const removeGame = (gameId) => games.delete(gameId);

// Lógica de JOGAR A CARTA
export const handlePlayCard = (gameId, userId, card) => {
    const game = games.get(gameId);
    if (!game) return { error: 'Jogo não encontrado' };
    
    // Validar turno
    if (Number(game.currentTurn) !== Number(userId)) return { error: 'Não é a tua vez!' };

    const isP1 = (Number(userId) === Number(game.player1_user_id));
    const hand = isP1 ? game.player1Hand : game.player2Hand;
    
    // Validar carta na mão
    const cardIndex = hand.findIndex(c => c.rank === card.rank && c.suit === card.suit);
    if (cardIndex === -1) return { error: 'Não tens essa carta na mão!' };

    // Jogar carta
    const [playedCard] = hand.splice(cardIndex, 1);
    game.table.push({ playedBy: userId, card: playedCard });

    // Verificar se a vaza acabou
    if (game.table.length === 1) {
        // Passa a vez
        game.currentTurn = isP1 ? game.player2_user_id : game.player1_user_id;
    } else {
        // FIM DA VAZA (2 Cartas)
        const firstPlay = game.table[0]; 
        const secondPlay = game.table[1];

        const winnerRelative = resolveRound(firstPlay.card, secondPlay.card, game.trumpSuit);
        
        let winnerId;
        if (winnerRelative === 1) winnerId = firstPlay.playedBy;
        else winnerId = secondPlay.playedBy;

        const points = (firstPlay.card.value || 0) + (secondPlay.card.value || 0);
        
        // Atribuir pontos
        if (Number(winnerId) === Number(game.player1_user_id)) game.player1_points += points;
        else game.player2_points += points;

        game.currentTurn = winnerId;
        
        // Pescar cartas (Só se o baralho ainda tiver cartas)
        if (game.deck.length > 0) {
            const winnerHand = (Number(winnerId) === Number(game.player1_user_id)) ? game.player1Hand : game.player2Hand;
            const loserHand = (Number(winnerId) === Number(game.player1_user_id)) ? game.player2Hand : game.player1Hand;

            if (game.deck.length > 0) winnerHand.push(game.deck.shift());
            if (game.deck.length > 0) loserHand.push(game.deck.shift());
        }

        game.lastRound = [...game.table];
        game.table = [];

        // Se o baralho está vazio E as mãos estão vazias
        if (game.deck.length === 0 && game.player1Hand.length === 0 && game.player2Hand.length === 0) {
            game.status = 'Ended';
            
            if (game.player1_points > game.player2_points) {
                game.winner = game.player1_user_id;
            } else if (game.player2_points > game.player1_points) {
                game.winner = game.player2_user_id;
            } else {
                game.winner = 'Draw'; // Empate
            }
        }
    }

    return game;
};