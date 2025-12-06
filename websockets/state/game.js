const games = new Map()
let currentGameID = 0

// --- CONSTANTES ---
const SUITS = ['Copas', 'Ouros', 'Paus', 'Espadas']
const RANKS = ['A', '7', 'K', 'J', 'Q', '6', '5', '4', '3', '2']

const CARD_VALUES = {
    'A': 11, '7': 10, 'K': 4, 'J': 3, 'Q': 2,
    '6': 0, '5': 0, '4': 0, '3': 0, '2': 0,
}

const CARD_HIERARCHY = {
    'A': 10, '7': 9, 'K': 8, 'J': 7, 'Q': 6,
    '6': 5, '5': 4, '4': 3, '3': 2, '2': 1,
}

// --- HELPERS ---
const createDeck = () => {
    let deck = []
    let id = 0
    for (const suit of SUITS) {
        for (const rank of RANKS) {
            deck.push({ 
                id: `server-${id++}`, 
                suit, 
                rank, 
                points: CARD_VALUES[rank] 
            })
        }
    }
    return deck
}

const shuffle = (array) => {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array
}

const getTrickWinner = (c1, c2, trumpSuit) => {
    const isTrump1 = c1.suit === trumpSuit
    const isTrump2 = c2.suit === trumpSuit

    if (isTrump1 && !isTrump2) return c1.playedBy
    if (!isTrump1 && isTrump2) return c2.playedBy

    if (c1.suit === c2.suit) {
        const rank1 = CARD_HIERARCHY[c1.rank]
        const rank2 = CARD_HIERARCHY[c2.rank]
        return rank1 > rank2 ? c1.playedBy : c2.playedBy
    }

    return c1.playedBy
}

// --- EXPORTED FUNCTIONS ---

export const createGame = (difficulty, user) => {
    currentGameID++
    
    const game = {
        id: currentGameID,
        difficulty: difficulty,
        creator: user.id,
        player1: user,
        player2: null,
        status: 'pending',
        
        deck: [],
        player1Hand: [],
        player2Hand: [],
        table: [],
        trumpSuit: null,
        trumpCard: null,
        
        player1Score: 0,
        player2Score: 0,
        currentTurn: null
    }

    games.set(currentGameID, game)
    return game
}

export const joinGame = (gameID, user) => {
    const game = games.get(gameID)
    if (game && !game.player2 && game.status === 'pending') {
        game.player2 = user
        game.status = 'playing'
        initializeBoard(game)
        return game
    }
    return null
}

const initializeBoard = (game) => {
    game.deck = shuffle(createDeck())
    
    const trunfo = game.deck.pop()
    game.trumpSuit = trunfo.suit
    game.trumpCard = trunfo
    game.deck.unshift(trunfo)

    const numCards = parseInt(game.difficulty)
    game.player1Hand = game.deck.splice(game.deck.length - numCards, numCards)
    game.player2Hand = game.deck.splice(game.deck.length - numCards, numCards)

    const isP1Starting = Math.random() < 0.5
    game.currentTurn = isP1Starting ? game.player1.id : game.player2.id
    
    console.log(`[Game #${game.id}] Started! Trump: ${game.trumpSuit}`)
}

export const playCard = (gameID, userID, card) => {
    const game = games.get(gameID)
    if (!game || game.status !== 'playing') return null

    if (game.currentTurn !== userID) return null

    let hand = (game.player1.id === userID) ? game.player1Hand : game.player2Hand
    
    const cardIndex = hand.findIndex(c => c.id === card.id)
    if (cardIndex === -1) return null 
    const playedCard = hand.splice(cardIndex, 1)[0]

    game.table.push({ ...playedCard, playedBy: userID })

    if (game.table.length === 2) {
        game.currentTurn = 'resolving'
    } else {
        game.currentTurn = (userID === game.player1.id) ? game.player2.id : game.player1.id
    }

    return game
}

export const resolveTrick = (gameID) => {
    const game = games.get(gameID)
    if (!game || game.table.length !== 2) return null

    const c1 = game.table[0]
    const c2 = game.table[1]

    const winnerID = getTrickWinner(c1, c2, game.trumpSuit)
    
    const points = c1.points + c2.points
    if (winnerID === game.player1.id) game.player1Score += points
    else game.player2Score += points

    game.table = []

    if (game.player1Hand.length === 0 && game.player2Hand.length === 0 && game.deck.length === 0) {
        game.status = 'finished'
        game.currentTurn = 'finished'
        return game
    }

    if (game.deck.length > 0) {
        const card1 = game.deck.pop()
        if (winnerID === game.player1.id) game.player1Hand.push(card1)
        else game.player2Hand.push(card1)

        if (game.deck.length > 0) {
            const card2 = game.deck.pop()
            if (winnerID === game.player1.id) game.player2Hand.push(card2)
            else game.player1Hand.push(card2)
        }
    }

    game.currentTurn = winnerID
    return game
}

// --- A FUNÇÃO QUE FALTAVA ---
export const removeGame = (gameID) => {
    const game = games.get(gameID)
    // Só podemos remover se o jogo ainda estiver à espera (pending)
    if (game && game.status === 'pending') {
        games.delete(gameID)
        return true
    }
    return false
}
// ----------------------------

export const getGames = () => Array.from(games.values())
export const getGame = (gameID) => games.get(gameID)