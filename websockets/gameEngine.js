// websockets/gameEngine.js

const games = new Map();

const SUITS = ["Copas", "Ouros", "Espadas", "Paus"];
const RANKS_POWER = ["2", "3", "4", "5", "6", "Q", "J", "K", "7", "A"];
const POINTS = { A: 11, 7: 10, K: 4, J: 3, Q: 2 };

// --- AUXILIARES ---

const createDeck = () => {
  let deck = [];
  for (let suit of SUITS) {
    for (let rank of RANKS_POWER) {
      deck.push({
        rank,
        suit,
        value: POINTS[rank] || 0,
        id: `${rank}-${suit}`,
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
  if (card1.suit === card2.suit) return power2 > power1 ? 2 : 1;
  return 1;
};

const sumCards = (cards) =>
  cards.reduce((acc, card) => acc + (card.value || 0), 0);

// --- TIMER LOGIC ---

const handleTimeout = (gameId, timeoutCallback) => {
  const game = games.get(gameId);
  if (!game) return;

  console.log(
    `⏰ Tempo esgotado para o jogo ${gameId}. Turno era de: ${game.currentTurn}`
  );

  const loserId = game.currentTurn;
  const winnerId =
    Number(loserId) === Number(game.player1_user_id)
      ? game.player2_user_id
      : game.player1_user_id;

  let extraPoints = 0;
  extraPoints += sumCards(game.player1Hand);
  extraPoints += sumCards(game.player2Hand);
  extraPoints += sumCards(game.deck);
  extraPoints += sumCards(game.table.map((t) => t.card));

  if (Number(winnerId) === Number(game.player1_user_id)) {
    game.player1_points += extraPoints;
  } else {
    game.player2_points += extraPoints;
  }

  game.player1Hand = [];
  game.player2Hand = [];
  game.deck = [];
  game.table = [];

  game.status = "Ended";
  game.winner = winnerId;
  game.reason = "Timeout";

  if (timeoutCallback) timeoutCallback(game);
};

const startTurnTimer = (game, timeoutCallback) => {
  // Limpar timer anterior se existir
  if (game.timer) clearTimeout(game.timer);

  const DURATION = 20000;
  game.turnDeadline = Date.now() + DURATION;

  // Criar novo timer
  game.timer = setTimeout(() => {
    handleTimeout(game.id, timeoutCallback);
  }, DURATION);
};

// --- API DO MOTOR ---

// 🔥 ATUALIZADO: Aceita handSize (default 3) e o callback passa para o fim
export const initGame = (
  gameId,
  player1Id,
  player2Id,
  handSize = 3,
  timeoutCallback
) => {
  const deck = shuffleDeck(createDeck());

  // Usa o handSize para distribuir (3 ou 9)
  const player1Hand = deck.splice(0, handSize);
  const player2Hand = deck.splice(0, handSize);

  const trumpCard = deck[0];
  deck.push(deck.shift());

  const gameState = {
    id: gameId,
    status: "Playing",
    player1_user_id: player1Id,
    player2_user_id: player2Id,
    deck,
    trumpCard,
    trumpSuit: trumpCard.suit,
    player1Hand,
    player2Hand,
    table: [],
    lastRound: null,
    player1_points: 0,
    player2_points: 0,
    currentTurn: player1Id,
    winner: null,
    turnDeadline: null,
    type: handSize === 9 ? "9" : "3", // Útil para debugging ou UI
  };

  // Definir timer como não-enumerável para o Socket.IO não o tentar enviar
  Object.defineProperty(gameState, "timer", {
    value: null,
    writable: true,
    enumerable: false,
    configurable: true,
  });

  games.set(gameId, gameState);

  startTurnTimer(gameState, timeoutCallback);

  return gameState;
};

export const getGame = (gameId) => games.get(gameId);

export const removeGame = (gameId) => {
  const game = games.get(gameId);
  if (game && game.timer) clearTimeout(game.timer);
  games.delete(gameId);
};

export const handlePlayCard = (gameId, userId, card, timeoutCallback) => {
  const game = games.get(gameId);
  if (!game) return { error: "Jogo não encontrado" };

  if (Number(game.currentTurn) !== Number(userId))
    return { error: "Não é a tua vez!" };

  const isP1 = Number(userId) === Number(game.player1_user_id);
  const hand = isP1 ? game.player1Hand : game.player2Hand;

  const cardIndex = hand.findIndex(
    (c) => c.rank === card.rank && c.suit === card.suit
  );
  if (cardIndex === -1) return { error: "Não tens essa carta!" };

  // REGRA ASSISTIR
  if (game.deck.length === 0 && game.table.length === 1) {
    const leadCard = game.table[0].card;
    if (card.suit !== leadCard.suit) {
      const hasSuitInHand = hand.some((c) => c.suit === leadCard.suit);
      if (hasSuitInHand)
        return { error: `És obrigado a assistir a ${leadCard.suit}!` };
    }
  }

  const [playedCard] = hand.splice(cardIndex, 1);
  game.table.push({ playedBy: userId, card: playedCard });

  // LÓGICA DE TURNO E TIMER
  if (game.table.length === 1) {
    game.currentTurn = isP1 ? game.player2_user_id : game.player1_user_id;
    startTurnTimer(game, timeoutCallback);
  } else {
    // Fim da Vaza
    const firstPlay = game.table[0];
    const secondPlay = game.table[1];
    const winnerRelative = resolveRound(
      firstPlay.card,
      secondPlay.card,
      game.trumpSuit
    );

    let winnerId =
      winnerRelative === 1 ? firstPlay.playedBy : secondPlay.playedBy;
    const points = (firstPlay.card.value || 0) + (secondPlay.card.value || 0);

    if (Number(winnerId) === Number(game.player1_user_id))
      game.player1_points += points;
    else game.player2_points += points;

    game.currentTurn = winnerId;

    if (game.deck.length > 0) {
      const winnerHand =
        Number(winnerId) === Number(game.player1_user_id)
          ? game.player1Hand
          : game.player2Hand;
      const loserHand =
        Number(winnerId) === Number(game.player1_user_id)
          ? game.player2Hand
          : game.player1Hand;
      if (game.deck.length > 0) winnerHand.push(game.deck.shift());
      if (game.deck.length > 0) loserHand.push(game.deck.shift());
    }

    game.lastRound = [...game.table];
    game.table = [];

    if (
      game.deck.length === 0 &&
      game.player1Hand.length === 0 &&
      game.player2Hand.length === 0
    ) {
      game.status = "Ended";
      if (game.timer) clearTimeout(game.timer);

      if (game.player1_points > game.player2_points)
        game.winner = game.player1_user_id;
      else if (game.player2_points > game.player1_points)
        game.winner = game.player2_user_id;
      else game.winner = "Draw";
    } else {
      startTurnTimer(game, timeoutCallback);
    }
  }

  return game;
};

// 🔥 ADICIONADO: Lógica de Desistência
export const handleResign = (gameId, userId, timeoutCallback) => {
  const game = games.get(gameId);
  if (!game) return { error: "Jogo não encontrado" };

  console.log(`🏳️ Jogador ${userId} desistiu do jogo ${gameId}`);

  const loserId = game.currentTurn;
  const winnerId =
    Number(userId) === Number(game.player1_user_id)
      ? game.player2_user_id
      : game.player1_user_id;

  let extraPoints = 0;
  extraPoints += sumCards(game.player1Hand);
  extraPoints += sumCards(game.player2Hand);
  extraPoints += sumCards(game.deck);
  extraPoints += sumCards(game.table.map((t) => t.card));

  if (Number(winnerId) === Number(game.player1_user_id)) {
    game.player1_points += extraPoints;
  } else {
    game.player2_points += extraPoints;
  }

  game.player1Hand = [];
  game.player2Hand = [];
  game.deck = [];
  game.table = [];

  game.status = "Ended";
  game.winner = winnerId;
  game.reason = "Resignation";

  if (game.timer) clearTimeout(game.timer);

  if (timeoutCallback) timeoutCallback(game);

  return game;
};
