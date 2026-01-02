import { createDeck, shuffleDeck, getCardPower } from "./deck.js";
import { setGameTimeout, clearGameTimeout } from "../utils/timer.js";

/**
 * Armazena o estado de todos os jogos ativos em memória.
 */
const games = new Map();

// --- HELPER INTERNO ---
// Decide se deve iniciar o temporizador com base no modo de jogo e no turno atual.
const checkAndStartTimer = (game) => {
  // Se o jogo acabou ou não está em progresso, não inicia timer
  if (game.status !== "Playing" && game.status !== "PL") return;

  // --- ALTERAÇÃO CRÍTICA: Restrição ao Multiplayer ---
  // O timer só inicia se o modo for 'multi'. 
  // No Singleplayer, o jogador pode demorar o tempo que quiser.
  if (game.mode === "multi") {
    setGameTimeout(game, handleGameTimeout);
  }
};

/**
 * G3/NF5: Finaliza o jogo por timeout.
 * Esta função é chamada pelo `src/utils/timer.js` quando o tempo acaba.
 */
export const handleGameTimeout = (gameRef) => {
  // 1. Busca a instância "Real" do jogo na memória
  const game = games.get(gameRef.id);

  if (!game) {
      console.log(`[ENGINE] Timeout ignorado. Jogo ${gameRef.id} já não existe.`);
      return;
  }

  // Dupla verificação de status
  if (game.status !== "Playing" && game.status !== "PL") return;

  console.log(`⌛ [ENGINE] Timeout processado para ${game.id}. Turno do Jogador: ${game.turnPlayerId}`);

  // 2. Verifica a injeção de dependência na instância real
  if (typeof game.onTimeout === 'function') {
    // Chama o handler externo (gameHandler.js) para processar a desistência
    game.onTimeout(game.id, game.turnPlayerId);
  } else {
    console.error("❌ ERRO CRÍTICO: game.onTimeout não está definido. O jogo ficará bloqueado.");
  }
  
  // Limpa referência interna
  clearGameTimeout(game);
};

export const getGames = () => Array.from(games.values());

export const getGame = (gameId) => games.get(gameId);

/**
 * Inicializa um novo jogo.
 */
export const createGame = (type = "3", user, mode = "multi", stake = 3, isMatch = false) => {
  const fullDeck = shuffleDeck(createDeck());
  const trumpCard = fullDeck[fullDeck.length - 1];

  const game = {
    id: `game-${Date.now()}`,
    type,
    mode,
    stake,
    isMatch,
    status: "Pending",
    player1: user,
    player2: null,
    deck: fullDeck,
    trumpCard,
    trumpSuit: trumpCard.suit,
    player1Hand: [],
    player2Hand: [],
    table: [],
    player1_points: 0,
    player2_points: 0,
    player1_marks: 0,
    player2_marks: 0,
    turnPlayerId: null,
    winner: null,
    api_id: null,
    stakeTurnPlayerId: null,
    
    // Propriedades técnicas para injeção de dependências e segurança
    systemToken: null, 
    onTimeout: null 
  };

  // Define a propriedade timer como não-enumerável
  Object.defineProperty(game, "timer", {
    value: null,
    writable: true,
    enumerable: false, 
    configurable: true,
  });

  game.turnDeadline = null;

  games.set(game.id, game);
  return game;
};

/**
 * Prepara a próxima ronda (após terminar o baralho ou match point).
 */
export const startNextRound = (gameId) => {
  const game = games.get(gameId);
  if (!game) return null;

  const fullDeck = shuffleDeck(createDeck());
  game.deck = fullDeck;
  game.trumpCard = fullDeck[fullDeck.length - 1];
  game.trumpSuit = game.trumpCard.suit;
  game.player1_points = 0;
  game.player2_points = 0;
  game.table = [];
  game.status = "Playing";

  const handSize = game.type === "9" ? 9 : 3;
  game.player1Hand = game.deck.splice(0, handSize);
  game.player2Hand = game.deck.splice(0, handSize);

  if (!game.turnPlayerId) {
      game.turnPlayerId = game.player1.id;
  }

  // Reinicia o timer para a nova ronda (respeitando a lógica multi/single)
  checkAndStartTimer(game);

  return game;
};

/**
 * Player 2 entra no jogo.
 */
export const joinGame = (gameId, user) => {
  const game = games.get(gameId);
  if (!game || game.status !== "Pending") return null;

  game.player2 = user;
  
  // Se for match, vai para Setup, senão começa logo
  game.status = game.isMatch ? "Setup" : "Playing";

  const handSize = game.type === "9" ? 9 : 3;
  game.player1Hand = game.deck.splice(0, handSize);
  game.player2Hand = game.deck.splice(0, handSize);

  // Define quem começa (Player 1 sempre começa no arranque)
  game.turnPlayerId = game.player1.id;

  // Se o jogo começar imediatamente (Single Game), inicia o timer
  if (game.status === "Playing") {
    checkAndStartTimer(game);
  }

  return game;
};

/**
 * Executa uma jogada.
 */
export const playCard = (gameId, userId, cardId) => {
  const game = games.get(gameId);

  // Validação de Turno e Estado
  if (!game || (game.status !== "Playing" && game.status !== "PL")) {
    return { game, valid: false, error: "O jogo não está ativo." };
  }
  
  if (String(game.turnPlayerId) !== String(userId)) {
    return { game, valid: false, error: "Aguarde o seu turno." };
  }

  const isP1 = String(userId) === String(game.player1.id);
  const hand = isP1 ? game.player1Hand : game.player2Hand;

  const cardIndex = hand.findIndex((c) => String(c.id) === String(cardId));
  if (cardIndex === -1) return { game, valid: false, error: "Carta inválida." };

  const playedCard = hand[cardIndex];

  // Regra de Renúncia
  if (game.deck.length === 0 && game.table.length === 1) {
    const leadCard = game.table[0].card;
    if (playedCard.suit !== leadCard.suit && hand.some((c) => c.suit === leadCard.suit)) {
      return { game, valid: false, error: "Regra: Deve assistir ao naipe!" };
    }
  }

  // --- Executa a jogada ---
  
  // 1. Para o timer do jogador atual
  clearGameTimeout(game);

  // 2. Move carta da mão para a mesa
  hand.splice(cardIndex, 1);
  game.table.push({ playerId: userId, card: playedCard });
  
  // 3. Lógica de transição de turno
  if (game.table.length === 1) {
    game.turnPlayerId = isP1 ? game.player2.id : game.player1.id;
    
    // Inicia timer para o próximo jogador (se for multi)
    checkAndStartTimer(game);
  } else {
    // Vaza completa
    game.turnPlayerId = null;
  }

  return { game, valid: true };
};

/**
 * Resolve a vaza.
 */
export const resolveTrick = (gameId) => {
  const game = games.get(gameId);
  if (!game || game.table.length !== 2) return null;

  const [t1, t2] = game.table;
  let trickWinnerId = t1.playerId;

  if (t1.card.suit === t2.card.suit) {
    if (getCardPower(t2.card.rank) > getCardPower(t1.card.rank)) {
        trickWinnerId = t2.playerId;
    }
  } else if (t2.card.suit === game.trumpSuit) {
    trickWinnerId = t2.playerId;
  }

  const trickPoints = t1.card.value + t2.card.value;
  if (String(trickWinnerId) === String(game.player1.id)) {
      game.player1_points += trickPoints;
  } else {
      game.player2_points += trickPoints;
  }

  if (game.deck.length > 0) {
    const isWinnerP1 = String(trickWinnerId) === String(game.player1.id);
    const pWinnerHand = isWinnerP1 ? game.player1Hand : game.player2Hand;
    const pLoserHand  = isWinnerP1 ? game.player2Hand : game.player1Hand;

    pWinnerHand.push(game.deck.shift());
    if (game.deck.length > 0) {
        pLoserHand.push(game.deck.shift());
    }
  }

  game.table = [];
  game.turnPlayerId = trickWinnerId;

  // Verifica Fim da Ronda/Jogo
  const handEmpty = game.player1Hand.length === 0 && game.player2Hand.length === 0;
  
  if (game.deck.length === 0 && handEmpty) {
    if (game.player1_points > 60) {
      const marks = game.player1_points === 120 ? 4 : game.player1_points >= 91 ? 2 : 1;
      game.player1_marks += marks;
    } else if (game.player2_points > 60) {
      const marks = game.player2_points === 120 ? 4 : game.player2_points >= 91 ? 2 : 1;
      game.player2_marks += marks;
    }

    const isMatchOver = game.isMatch ? (game.player1_marks >= 4 || game.player2_marks >= 4) : true;

    if (isMatchOver) {
      game.status = "Ended";
      clearGameTimeout(game); 
      
      if (game.player1_marks > game.player2_marks) game.winner = game.player1.id;
      else if (game.player2_marks > game.player1_marks) game.winner = game.player2.id;
      else if (!game.isMatch && game.player1_points > game.player2_points) game.winner = game.player1.id;
      else if (!game.isMatch && game.player2_points > game.player1_points) game.winner = game.player2.id;
      else game.winner = "Draw";

    } else {
      game.status = "RoundEnded"; 
      clearGameTimeout(game);
    }
  } else {
    // Jogo continua: Reinicia o timer para o vencedor da vaza
    checkAndStartTimer(game);
  }

  return game;
};

export const removeGame = (gameId) => {
  const game = games.get(gameId);
  if (game) {
      clearGameTimeout(game);
  }
  return games.delete(gameId);
};