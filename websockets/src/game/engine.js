import { createDeck, shuffleDeck, getCardPower } from "./deck.js";
import { setGameTimeout } from "../utils/timer.js";

const games = new Map();

// --- TIMEOUT HANDLER ---

/**
 * Lida com o fim do tempo de jogada (20s).
 * Regra: Se o tempo esgotar, o oponente recebe todas as cartas e pontos restantes.
 */
const handleGameTimeout = (game) => {
  const loserId = game.turnPlayerId;
  const winnerId = (loserId === game.player1.id) ? game.player2.id : game.player1.id;

  // Função auxiliar para somar pontos de um array de cartas
  const sumCards = (cards) => cards.reduce((acc, c) => acc + c.value, 0);
  
  // Calcular pontos restantes (Mãos + Baralho + Mesa)
  let remainingPoints = 0;
  remainingPoints += sumCards(game.player1Hand);
  remainingPoints += sumCards(game.player2Hand);
  remainingPoints += sumCards(game.deck);
  remainingPoints += sumCards(game.table.map(t => t.card));

  // Atribuir pontos ao vencedor
  if (winnerId === game.player1.id) {
    game.player1_points += remainingPoints;
  } else {
    game.player2_points += remainingPoints;
  }

  // Atualizar estado
  game.status = "Ended";
  game.winner = winnerId;
  game.reason = "Timeout";
  
  // Limpar dados sensíveis
  game.player1Hand = [];
  game.player2Hand = [];
  game.deck = [];
  game.table = [];

  // O Timer é limpo automaticamente pelo setGameTimeout na próxima iteração ou fim
};

// --- CORE FUNCTIONS ---

export const getGames = () => Array.from(games.values());

export const createGame = (type = '3', user) => {
  const deck = shuffleDeck(createDeck());
  
  // Regra: Bisca de 3 ou Bisca de 9
  const handSize = type === '9' ? 9 : 3;
  const player1Hand = deck.splice(0, handSize);
  
  // Lógica do Trunfo: A última carta é virada para definir o trunfo 
  // Aqui usamos a primeira do array baralhado e movemo-la para o fim (fundo do baralho)
  const trumpCard = deck[0];
  deck.push(deck.shift()); 

  const game = {
    id: Date.now().toString(),
    type, // '3' ou '9'
    status: "Pending",
    player1: user,
    player2: null,
    deck,
    trumpCard,
    trumpSuit: trumpCard.suit,
    player1Hand,
    player2Hand: [], // Será distribuída quando o P2 entrar
    table: [],
    player1_points: 0,
    player2_points: 0,
    turnPlayerId: user.id, // Será atualizado no joinGame
    winner: null
  };

  // Definir timer como não enumerável para não ser enviado via Socket.io
  Object.defineProperty(game, "timer", {
    value: null, writable: true, enumerable: false, configurable: true
  });

  games.set(game.id, game);
  return game;
};

export const joinGame = (gameId, user) => {
  const game = games.get(gameId);
  if (!game || game.status !== "Pending") return null;

  game.player2 = user;
  game.status = "Playing";
  
  // Distribuir cartas ao Jogador 2
  const handSize = game.type === '9' ? 9 : 3;
  game.player2Hand = game.deck.splice(0, handSize);
  
  // Regra: O "não-dealer" (quem não baralhou/criou) joga primeiro 
  // Assumimos que o criador (P1) é o dealer.
  game.turnPlayerId = game.player2.id; 

  // Iniciar timer para o primeiro jogador
  setGameTimeout(game, handleGameTimeout);
  
  return game;
};

export const removeGame = (gameId) => {
  const game = games.get(gameId);
  if (game && game.timer) clearTimeout(game.timer);
  return games.delete(gameId);
};

// --- GAMEPLAY FUNCTIONS ---

export const playCard = (gameId, userId, card) => {
  const game = games.get(gameId);
  if (!game || game.status !== "Playing") return { game: null, valid: false };

  // 1. Verificar Turno
  if (game.turnPlayerId !== userId) return { game, valid: false };

  // 2. Localizar Carta na Mão
  const isP1 = (userId === game.player1.id);
  const hand = isP1 ? game.player1Hand : game.player2Hand;
  
  // Compara rank e suit para encontrar o índice
  const cardIndex = hand.findIndex(c => c.rank === card.rank && c.suit === card.suit);
  
  if (cardIndex === -1) return { game, valid: false }; // Carta não encontrada

  // 3. Regra de Assistir (Apenas na fase final, sem baralho) 
  if (game.deck.length === 0 && game.table.length > 0) {
    const leadCard = game.table[0].card;
    // Se a carta jogada não for do mesmo naipe da carta de saída
    if (card.suit !== leadCard.suit) {
      // Verificar se o jogador tem cartas desse naipe na mão
      const hasSuit = hand.some(c => c.suit === leadCard.suit);
      if (hasSuit) {
        return { game, valid: false, message: `É obrigado a assistir a ${leadCard.suit}!` };
      }
    }
  }

  // 4. Mover carta da mão para a mesa
  const [played] = hand.splice(cardIndex, 1);
  game.table.push({ playerId: userId, card: played });

  // 5. Atualizar Turno
  if (game.table.length === 1) {
    // Se só há 1 carta, passa a vez ao outro jogador
    game.turnPlayerId = isP1 ? game.player2.id : game.player1.id;
    // Reinicia timer para o próximo jogador
    setGameTimeout(game, handleGameTimeout);
  } else {
    // Vaza completa (2 cartas). Pausa o timer enquanto se espera pela resolução visual.
    if (game.timer) clearTimeout(game.timer);
    game.turnPlayerId = null; // Ninguém joga durante a pausa de resolução
  }

  return { game, valid: true };
};

export const resolveTrick = (gameId) => {
  const game = games.get(gameId);
  if (!game || game.table.length !== 2) return null;

  const [play1, play2] = game.table; // play1 jogou primeiro, play2 respondeu
  
  // Determinar Vencedor da Vaza 
  let winnerId = play1.playerId;
  const c1 = play1.card;
  const c2 = play2.card;

  if (c1.suit === c2.suit) {
    // Mesmo naipe: ganha a carta mais alta
    if (getCardPower(c2.rank) > getCardPower(c1.rank)) winnerId = play2.playerId;
  } else {
    // Naipes diferentes: se a segunda for trunfo, ganha a segunda
    if (c2.suit === game.trumpSuit) winnerId = play2.playerId;
    // Caso contrário, mantém-se o vencedor da primeira carta 
  }

  // Atribuir Pontos
  const points = c1.value + c2.value;
  if (winnerId === game.player1.id) game.player1_points += points;
  else game.player2_points += points;

  // Comprar Cartas (Se o baralho não estiver vazio) 
  if (game.deck.length > 0) {
    // O vencedor da vaza compra primeiro
    const winnerHand = (winnerId === game.player1.id) ? game.player1Hand : game.player2Hand;
    const loserHand = (winnerId === game.player1.id) ? game.player2Hand : game.player1Hand;
    
    if (game.deck.length > 0) winnerHand.push(game.deck.shift());
    if (game.deck.length > 0) loserHand.push(game.deck.shift());
  }

  // Limpar Mesa
  game.table = [];
  
  // O vencedor da vaza inicia a próxima
  game.turnPlayerId = winnerId;

  // Verificar Fim de Jogo
  // O jogo acaba quando não há cartas no baralho nem nas mãos 
  if (game.deck.length === 0 && game.player1Hand.length === 0 && game.player2Hand.length === 0) {
    game.status = "Ended";
    
    // Determinar vencedor da partida (>= 61 pontos)
    if (game.player1_points > 60) game.winner = game.player1.id;
    else if (game.player2_points > 60) game.winner = game.player2.id;
    else game.winner = "Draw"; // Empate 
    
  } else {
    // Se o jogo continua, inicia timer para o vencedor jogar
    setGameTimeout(game, handleGameTimeout);
  }

  return game;
};