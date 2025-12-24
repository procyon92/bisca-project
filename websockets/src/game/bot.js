import { getCardPower } from "./deck.js";

/**
 * Calcula a jogada do Bot de acordo com as regras do Bisca.
 * O bot é simples: segue as regras e tenta ganhar a vaza se jogar em segundo.
 * Se não conseguir ganhar, joga a carta mais baixa.
 * * @param {Object} game - O estado atual do jogo
 * @returns {Object} A carta escolhida para jogar
 */
export const getBotMove = (game) => {
  // O Bot é sempre o player2 no modo Single Player
  const hand = game.player2Hand; 
  const trumpSuit = game.trumpSuit;
  // Verifica se existe carta na mesa (se o bot joga em 2º)
  const tableCard = game.table.length > 0 ? game.table[0].card : null;

  // --- CENÁRIO 1: BOT JOGA PRIMEIRO ---
  if (!tableCard) {
    // Estratégia simples: Joga a carta de menor valor para não arriscar pontos altos
    return getLowestCard(hand);
  }

  // --- CENÁRIO 2: BOT JOGA EM SEGUNDO ---
  const leadSuit = tableCard.suit;
  const isTableTrump = tableCard.suit === trumpSuit;
  const tablePower = getCardPower(tableCard.rank);

  // 1. Determinar cartas jogáveis (Regra de Assistir)
  let playableCards = hand;

  // Se o baralho acabou, é obrigatório assistir ao naipe se possível 
  if (game.deck.length === 0) {
    const cardsOfLeadSuit = hand.filter(c => c.suit === leadSuit);
    if (cardsOfLeadSuit.length > 0) {
      playableCards = cardsOfLeadSuit;
    } 
    // Se não tiver do naipe, pode jogar qualquer outra (trunfo ou não)
  }
  // Se o baralho NÃO acabou, não há obrigação de assistir 

  // 2. Tentar ganhar a vaza
  const winningCards = playableCards.filter(card => {
    const isCardTrump = card.suit === trumpSuit;
    const isSameSuit = card.suit === leadSuit;

    if (isTableTrump) {
      // Se a mesa tem trunfo, só ganhamos com trunfo maior
      return isCardTrump && getCardPower(card.rank) > tablePower;
    } else {
      // Se a mesa NÃO tem trunfo
      if (isCardTrump) return true; // Qualquer trunfo ganha
      if (isSameSuit) return getCardPower(card.rank) > tablePower; // Mesmo naipe maior ganha 
    }
    return false;
  });

  if (winningCards.length > 0) {
    // Se tem cartas para ganhar, escolhe a mais "barata" entre elas
    // Ex: Ganhar com Dama (2pts) é melhor que ganhar com Ás (11pts)
    return getLowestCard(winningCards);
  }

  // 3. Se não consegue ganhar, joga a carta de menor valor possível
  return getLowestCard(playableCards);
};

/**
 * Auxiliar: Retorna a carta com menor valor (pontos).
 * Critério de desempate: Menor poder (rank).
 */
const getLowestCard = (cards) => {
  return cards.reduce((prev, curr) => {
    // Primeiro compara valor em pontos (0, 2, 3, 4, 10, 11)
    if (prev.value < curr.value) return prev;
    if (curr.value < prev.value) return curr;
    
    // Se valores iguais (ex: duas cartas de 0 pontos), usa o rank (poder) mais baixo
    return getCardPower(prev.rank) < getCardPower(curr.rank) ? prev : curr;
  });
};