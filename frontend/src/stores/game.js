import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './auth'
import socketService from '@/services/socket'

/**
 * G3/G4: Store principal para gestão do estado de jogo em tempo real.
 * Centraliza dados vindos do Socket.io e fornece Getters computados para a UI.
 */
export const useGameStore = defineStore('game', () => {
  const authStore = useAuthStore()

  // --- ESTADO (STATE) ---
  const multiplayerGames = ref([]) // Lista de salas no Lobby
  const activeMultiplayerGame = ref(null) // Dados do jogo atual em curso
  const gameResult = ref(null) // Resumo final após conclusão
  const incomingStakeProposal = ref(null) // Proposta de aumento de aposta pendente
  const isLoading = ref(false) // Estado de carregamento global

  /**
   * G3: Controlo de turno para negociação de Stake (Aposta).
   * Contém o ID do jogador que tem o direito de propor um aumento neste momento.
   */
  const stakeTurnPlayerId = ref(null)

  // --- AUXILIARES (HELPERS) ---

  /**
   * Identifica de forma única o utilizador atual.
   * Prioriza o ID da base de dados (se logado) ou o ID temporário do Socket.
   */
  const currentUserId = computed(() => {
    if (authStore.user?.id) return authStore.user.id
    if (socketService.socket?.id) return `anon-${socketService.socket.id}`
    return null
  })

  // --- GETTERS (PROPRIEDADES COMPUTADAS) ---

  /**
   * Verifica se o utilizador local é o Criador da sala (Player 1).
   */
  const isPlayer1 = computed(() => {
    const game = activeMultiplayerGame.value
    if (!game || !currentUserId.value) return false

    // Suporte robusto a diferentes formatos de ID vindos do backend
    const p1Id = game.player1?.id || game.player1_user_id || game.player1
    return String(p1Id) === String(currentUserId.value)
  })

  /**
   * Retorna o objeto do Oponente (Nome, ID).
   * Útil para exibir no Topo da UI.
   */
  const opponent = computed(() => {
    const game = activeMultiplayerGame.value
    if (!game) return null
    return isPlayer1.value ? game.player2 : game.player1
  })

  /**
   * G3: Valida se o utilizador tem permissão para propor um aumento de stake.
   */
  const canIProposeStake = computed(() => {
    // Se o stakeTurnPlayerId não estiver definido na store, tenta ler do objeto de jogo
    const turnId = stakeTurnPlayerId.value || activeMultiplayerGame.value?.stakeTurnPlayerId
    if (!turnId) return false
    return String(turnId) === String(currentUserId.value)
  })

  /**
   * Retorna as cartas na mão do utilizador local.
   */
  const myHand = computed(() => {
    const game = activeMultiplayerGame.value
    if (!game) return []
    return isPlayer1.value ? game.player1Hand : game.player2Hand
  })

  /**
   * Retorna o número de cartas que o oponente tem na mão.
   */
  const opponentHandCount = computed(() => {
    const game = activeMultiplayerGame.value
    if (!game) return 0
    const oppHand = isPlayer1.value ? game.player2Hand : game.player1Hand
    return oppHand ? oppHand.length : 0
  })

  /**
   * Verifica se é o turno de jogar do utilizador local.
   */
  const isMyTurn = computed(() => {
    const game = activeMultiplayerGame.value
    if (!game || !currentUserId.value) return false
    const turnId = game.turnPlayerId
    return String(turnId) === String(currentUserId.value)
  })

  /**
   * NOVO: Retorna o Deadline (Timestamp) para o componente TurnTimer.vue
   */
  const turnDeadline = computed(() => {
    return activeMultiplayerGame.value?.turnDeadline || null
  })

  /**
   * Getters de visibilidade da mesa (Trunfo e Deck).
   */
  const tableCards = computed(() => activeMultiplayerGame.value?.table || [])
  const trumpCard = computed(() => activeMultiplayerGame.value?.trumpCard || null)
  const trumpSuit = computed(() => activeMultiplayerGame.value?.trumpSuit || '')

  const deckCount = computed(() => {
    const deck = activeMultiplayerGame.value?.deck
    if (Array.isArray(deck)) return deck.length
    return activeMultiplayerGame.value?.deckCount || 0
  })

  /**
   * Pontuação acumulada na ronda atual.
   */
  const myScore = computed(() => {
    const game = activeMultiplayerGame.value
    if (!game) return 0
    return isPlayer1.value ? game.player1_points || 0 : game.player2_points || 0
  })

  const opponentScore = computed(() => {
    const game = activeMultiplayerGame.value
    if (!game) return 0
    return isPlayer1.value ? game.player2_points || 0 : game.player1_points || 0
  })

  /**
   * G3: Lógica de Identificação de Match e Marcas.
   */
  const isMatch = computed(() => !!activeMultiplayerGame.value?.isMatch)

  const myMarks = computed(() => {
    const game = activeMultiplayerGame.value
    if (!game || !isMatch.value) return 0
    return isPlayer1.value ? game.player1_marks || 0 : game.player2_marks || 0
  })

  const opponentMarks = computed(() => {
    const game = activeMultiplayerGame.value
    if (!game || !isMatch.value) return 0
    return isPlayer1.value ? game.player2_marks || 0 : game.player1_marks || 0
  })

  // --- AÇÕES (ACTIONS) ---

  /**
   * Atualiza o estado do jogo com dados vindos do Socket.
   * Centraliza a atualização para garantir que campos reativos auxiliares (como stakeTurn) fiquem sincronizados.
   */
  const updateGame = (gameData) => {
    activeMultiplayerGame.value = gameData
    if (gameData.stakeTurnPlayerId) {
      stakeTurnPlayerId.value = gameData.stakeTurnPlayerId
    }
  }

  /**
   * G4: Processa os dados finais enviados pelo Socket e gera o resumo para a UI.
   * Agora aceita diretamente o OBJETO GAME completo vindo do backend.
   */
  const handleGameEnd = (endedGame) => {
    if (!currentUserId.value || !activeMultiplayerGame.value) return

    // Atualiza o estado uma última vez para garantir consistência
    activeMultiplayerGame.value = endedGame

    const myId = currentUserId.value
    // O backend envia 'winner' como o ID do vencedor
    const isWinner = String(endedGame.winner) === String(myId)
    const wasIPlayer1 = isPlayer1.value

    // Determina o título visual do resultado (NF5)
    let type = 'Fim da Partida'

    // Tratamento de mensagens específicas baseadas no motivo (Timeout/Desistência)
    if (endedGame.endReason === 'Resignation/Timeout' || endedGame.endReason === 'timeout') {
      type = isWinner ? 'VITÓRIA POR DESISTÊNCIA ⚡' : 'DERROTA POR TEMPO ⌛'
    } else if (isMatch.value) {
        // Se for match, verifica se alguém atingiu 4 marcas
        const p1m = endedGame.player1_marks || 0
        const p2m = endedGame.player2_marks || 0
        if (p1m >= 4 || p2m >= 4) {
             type = isWinner ? 'VITÓRIA NA PARTIDA! 🏆' : 'DERROTA NA PARTIDA ❌'
        } else {
             type = isWinner ? 'VITÓRIA NO JOGO' : 'DERROTA NO JOGO'
        }
    } else {
        type = isWinner ? 'VITÓRIA!' : 'DERROTA'
    }

    if (endedGame.winner === 'Draw') type = 'EMPATE 🤝'

    // Preenche o objeto que o GameView utiliza para mostrar o modal final
    gameResult.value = {
      isWinner,
      isDraw: endedGame.winner === 'Draw',
      // Mapeamento correto das chaves do backend (player1_points)
      myPoints: wasIPlayer1 ? endedGame.player1_points : endedGame.player2_points,
      opPoints: wasIPlayer1 ? endedGame.player2_points : endedGame.player1_points,
      myMarks: wasIPlayer1 ? endedGame.player1_marks : endedGame.player2_marks,
      opMarks: wasIPlayer1 ? endedGame.player2_marks : endedGame.player1_marks,
      type,
      reason: endedGame.endReason || 'Normal',
    }

    activeMultiplayerGame.value.status = 'Ended'

    // Atualiza o saldo do utilizador (fetch user profile)
    if (authStore.user) {
      authStore.refreshUser() // Garante que as coins são atualizadas na UI
    }
  }

  /**
   * Limpa todo o estado relacionado com o jogo ativo.
   */
  const resetState = () => {
    activeMultiplayerGame.value = null
    gameResult.value = null
    incomingStakeProposal.value = null
    isLoading.value = false
    stakeTurnPlayerId.value = null
  }

  return {
    // State
    multiplayerGames,
    activeMultiplayerGame,
    gameResult,
    incomingStakeProposal,
    isLoading,
    stakeTurnPlayerId,
    // Getters
    currentUserId,
    isPlayer1,
    opponent,
    canIProposeStake,
    myHand,
    opponentHandCount,
    tableCards,
    isMyTurn,
    turnDeadline, // Novo Getter Essencial
    trumpCard,
    trumpSuit,
    deckCount,
    myScore,
    opponentScore,
    isMatch,
    myMarks,
    opponentMarks,
    // Actions
    updateGame,
    handleGameEnd,
    resetState,
  }
})
