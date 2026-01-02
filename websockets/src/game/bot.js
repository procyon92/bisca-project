import { getCardPower } from "./deck.js";

/**
 * G3: Calcula a jogada do Bot de acordo com as regras oficiais da Bisca.
 * Estratégia:
 * 1. Se joga primeiro: Lança a carta mais baixa (preservar trunfos/pontos).
 * 2. Se joga em segundo: Tenta ganhar a vaza com a carta mínima necessária.
 * 3. Se não consegue ganhar: Lança a carta mais baixa ("lixo").
 * * @param {Object} game - O estado atual do jogo
 * @returns {Object} A carta escolhida para jogar
 */
export const getBotMove = (game) => {
    // O Bot é sempre o player2 no modo Single Player
    const hand = game.player2Hand; 
    const trumpSuit = game.trumpSuit;
    
    if (!hand || hand.length === 0) return null;

    // Verifica se existe carta na mesa (se o bot joga em 2º)
    const tableCard = game.table.length > 0 ? game.table[0].card : null;

    // --- CENÁRIO 1: BOT JOGA PRIMEIRO ---
    if (!tableCard) {
        return getLowestCard(hand, trumpSuit);
    }

    // --- CENÁRIO 2: BOT JOGA EM SEGUNDO ---
    const leadSuit = tableCard.suit;
    const isTableTrump = leadSuit === trumpSuit;
    const tablePower = getCardPower(tableCard.rank);

    /**
     * 1. Determinar cartas legalmente jogáveis (Regra de Assistir/NF)
     * Quando o deck acaba, é obrigatório seguir o naipe (leadSuit).
     */
    let playableCards = hand;
    if (game.deck.length === 0) {
        const cardsOfLeadSuit = hand.filter(c => c.suit === leadSuit);
        if (cardsOfLeadSuit.length > 0) {
            playableCards = cardsOfLeadSuit;
        } 
    }

    /**
     * 2. Tentar encontrar cartas que ganham a vaza
     */
    const winningCards = playableCards.filter(card => {
        const isCardTrump = card.suit === trumpSuit;
        const isSameSuit = card.suit === leadSuit;

        if (isTableTrump) {
            // Mesa tem trunfo: só ganhamos com trunfo superior
            return isCardTrump && getCardPower(card.rank) > tablePower;
        } else {
            // Mesa não tem trunfo: qualquer trunfo ganha ou carta maior do mesmo naipe
            if (isCardTrump) return true;
            if (isSameSuit) return getCardPower(card.rank) > tablePower;
        }
        return false;
    });

    if (winningCards.length > 0) {
        // Se pode ganhar, escolhe a carta vencedora que vale menos pontos (getLowestCard)
        return getLowestCard(winningCards, trumpSuit);
    }

    /**
     * 3. Se não consegue ganhar, "descarta" a carta mais fraca
     */
    return getLowestCard(playableCards, trumpSuit);
};

/**
 * Auxiliar: Retorna a carta com menor valor (pontos).
 * Critério de desempate: Menor poder (rank) e evitar gastar trunfos desnecessariamente.
 */
const getLowestCard = (cards, trumpSuit) => {
    if (!cards || cards.length === 0) return null;
    
    return cards.reduce((prev, curr) => {
        const valPrev = prev.value || 0;
        const valCurr = curr.value || 0;

        // 1. Prioridade: Cartas que não são trunfo são "mais baixas" (preferíveis para descarte)
        if (prev.suit === trumpSuit && curr.suit !== trumpSuit) return curr;
        if (prev.suit !== trumpSuit && curr.suit === trumpSuit) return prev;

        // 2. Comparação por pontos (A, 7, K, J, Q...)
        if (valPrev < valCurr) return prev;
        if (valCurr < valPrev) return curr;
        
        // 3. Critério de desempate: Menor poder de captura (Rank)
        return getCardPower(prev.rank) <= getCardPower(curr.rank) ? prev : curr;
    });
};