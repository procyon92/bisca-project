const games = new Map()
let currentGameID = 0

// --- CONSTANTES BISCA ---
const SUITS = ['Copas', 'Ouros', 'Paus', 'Espadas']
const RANKS = ['A', '7', 'K', 'J', 'Q', '6', '5', '4', '3', '2']
const CARD_VALUES = {
    'A': 11, '7': 10, 'K': 4, 'J': 3, 'Q': 2,
    '6': 0, '5': 0, '4': 0, '3': 0, '2': 0,
}

// --- HELPERS ---
const createDeck = () => {
    let deck = []
    let id = 0
    for (const suit of SUITS) {
        for (const rank of RANKS) {
            deck.push({ 
                id: `server-${id++}`, // ID único para o servidor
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

// --- CORE FUNCTIONS ---

export const createGame = (difficulty, user) => {
    currentGameID++
    
    const game = {
        id: currentGameID,
        difficulty: difficulty,
        creator: user.id,
        player1: user,
        player2: null,
        
        // Estado do Jogo
        status: 'pending',
        deck: [],
        player1Hand: [],
        player2Hand: [],
        table: [],
        trumpSuit: null,
        trumpCard: null,
        player1Score: 0,
        player2Score: 0,
        currentTurn: null // Será definido quando o jogo começar
    }

    games.set(currentGameID, game)
    return game
}

export const joinGame = (gameID, user) => {
    const game = games.get(gameID)
    if (game && !game.player2 && game.status === 'pending') {
        game.player2 = user
        game.status = 'playing'
        
        // --- INICIAR LÓGICA DO JOGO (DAR CARTAS) ---
        initializeBoard(game)
        
        return game
    }
    return null
}

// Função interna para distribuir as cartas quando o P2 entra
const initializeBoard = (game) => {
    // 1. Criar e Baralhar
    game.deck = shuffle(createDeck())

    // 2. Definir Trunfo
    const trunfo = game.deck.pop()
    game.trumpSuit = trunfo.suit
    game.trumpCard = trunfo
    game.deck.unshift(trunfo)

    // 3. Distribuir
    const numCards = parseInt(game.difficulty) // 3 ou 9
    
    game.player1Hand = game.deck.splice(game.deck.length - numCards, numCards)
    game.player2Hand = game.deck.splice(game.deck.length - numCards, numCards)

    // 4. Definir quem começa (Sorteio)
    const isP1Starting = Math.random() < 0.5
    game.currentTurn = isP1Starting ? game.player1.id : game.player2.id
    
    console.log(`[Game #${game.id}] Started! Trump: ${game.trumpSuit}. Turn: ${game.currentTurn}`)
}

export const playCard = (gameID, userID, card) => {
    const game = games.get(gameID)
    if (!game || game.status !== 'playing') return null

    // 1. Verificar se é a vez deste jogador
    if (game.currentTurn !== userID) {
        console.log(`[Game #${gameID}] Ignorado: Jogada fora de vez de ${userID}`)
        return null
    }

    // 2. Identificar qual é a mão do jogador (P1 ou P2)
    let hand = null
    if (game.player1.id === userID) hand = game.player1Hand
    else if (game.player2.id === userID) hand = game.player2Hand
    else return null // Jogador não pertence ao jogo

    // 3. Encontrar e remover a carta da mão
    // (Usamos o ID da carta que definimos no createDeck: 'server-x')
    const cardIndex = hand.findIndex(c => c.id === card.id)
    if (cardIndex === -1) return null // Carta não está na mão (batota?)

    // Remove da mão
    const playedCard = hand.splice(cardIndex, 1)[0]

    // 4. Adicionar à mesa
    game.table.push({
        ...playedCard,
        playedBy: userID // Marcamos quem jogou para o Frontend saber desenhar "Tu" vs "Bot"
    })

    // 5. Lógica de Turno Simples (Passa a vez ao outro)
    // (NOTA: Isto muda quando implementarmos a resolução da vaza)
    if (game.table.length < 2) {
        game.currentTurn = (userID === game.player1.id) ? game.player2.id : game.player1.id
    } else {
        // A mesa está cheia (2 cartas).
        // Vamos deixar o turno igual por enquanto, para podermos ver as cartas.
        // O próximo passo será "Resolver Vaza" (timer -> limpar mesa).
        game.currentTurn = 'resolving' 
    }

    return game
}

export const getGames = () => {
    return Array.from(games.values())
}

export const getGame = (gameID) => games.get(gameID)