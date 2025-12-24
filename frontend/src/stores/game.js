import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './auth'

export const useGameStore = defineStore('game', () => {
  const authStore = useAuthStore()

  // --- STATE ---

  // List of games available in the Lobby
  const multiplayerGames = ref([])

  // The current active game object (Synced with Server via Socket)
  const activeMultiplayerGame = ref(null)

  // Stores final results to show in the "Game Over" modal
  const gameResult = ref(null)

  // Stores a proposal from the opponent to raise the stake (Match Mode)
  // Format: { proposedBy: userId, amount: number }
  const incomingStakeProposal = ref(null)

  // --- GETTERS (Helpers to map Server Data -> UI) ---

  // 1. Identity Helpers
  const isPlayer1 = computed(() => {
    if (!activeMultiplayerGame.value || !authStore.user) return false
    // Ensure we compare numbers or strings consistently
    return Number(activeMultiplayerGame.value.player1_user_id) === Number(authStore.user.id)
  })

  // 2. Hand & Table Helpers
  const myHand = computed(() => {
    if (!activeMultiplayerGame.value) return []
    return isPlayer1.value ? activeMultiplayerGame.value.player1Hand : activeMultiplayerGame.value.player2Hand
  })

  const opponentHandCount = computed(() => {
    if (!activeMultiplayerGame.value) return 0
    const hand = isPlayer1.value ? activeMultiplayerGame.value.player2Hand : activeMultiplayerGame.value.player1Hand
    // In MP, server might send empty array, but usually sends array of hidden objects or just count
    return hand ? hand.length : 0
  })

  const tableCards = computed(() => activeMultiplayerGame.value?.table || [])

  // 3. Game State Helpers
  const isMyTurn = computed(() => {
    return Number(activeMultiplayerGame.value?.turnPlayerId) === Number(authStore.user?.id)
  })

  const turnDeadline = computed(() => activeMultiplayerGame.value?.turnDeadline || null)

  const trumpCard = computed(() => activeMultiplayerGame.value?.trumpCard || null)

  const trumpSuit = computed(() => activeMultiplayerGame.value?.trumpSuit || '')

  const deckCount = computed(() => activeMultiplayerGame.value?.deck?.length || 0)

  // 4. Scoring Helpers
  const myScore = computed(() => {
    if (!activeMultiplayerGame.value) return 0
    return isPlayer1.value ? activeMultiplayerGame.value.player1_points : activeMultiplayerGame.value.player2_points
  })

  const opponentScore = computed(() => {
    if (!activeMultiplayerGame.value) return 0
    return isPlayer1.value ? activeMultiplayerGame.value.player2_points : activeMultiplayerGame.value.player1_points
  })

  // 5. Match (Partida) Helpers
  const isMatch = computed(() => !!activeMultiplayerGame.value?.match_id)

  const currentStake = computed(() => activeMultiplayerGame.value?.stake || 0) // Default stake is usually 1 or 10

  const myMarks = computed(() => {
    if (!isMatch.value) return 0
    return isPlayer1.value ? activeMultiplayerGame.value.player1_marks : activeMultiplayerGame.value.player2_marks
  })

  const opponentMarks = computed(() => {
    if (!isMatch.value) return 0
    return isPlayer1.value ? activeMultiplayerGame.value.player2_marks : activeMultiplayerGame.value.player1_marks
  })

  // --- ACTIONS ---

  // Handle Game Over Logic
  const handleGameEnd = (resultData) => {
    // resultData format expected: { winnerId, p1Points, p2Points, reason, isDraw }

    const isWinner = Number(resultData.winnerId) === Number(authStore.user?.id)
    const myPoints = isPlayer1.value ? resultData.p1Points : resultData.p2Points
    const opPoints = isPlayer1.value ? resultData.p2Points : resultData.p1Points

    // Determine Victory Type (Visual flair)
    let type = 'Jogo Terminado'
    let earnedMarks = 0

    if (myPoints === 120) {
        type = 'BANDEIRA (120)'
        earnedMarks = 4
    } else if (myPoints > 90) {
        type = 'CAPOTE (>90)'
        earnedMarks = 2
    } else if (isWinner) {
        type = 'Vitória Simples'
        earnedMarks = 1
    } else if (resultData.isDraw) {
        type = 'Empate'
    }

    gameResult.value = {
      isWinner,
      isDraw: !!resultData.isDraw,
      winnerId: resultData.winnerId,
      myPoints,
      opPoints,
      type,
      earnedMarks, // Helps show "You earned X marks" in the modal
      reason: resultData.reason // e.g., "Deck empty" or "Player disconnected"
    }
  }

  const resetState = () => {
    activeMultiplayerGame.value = null
    gameResult.value = null
    incomingStakeProposal.value = null
  }

  return {
    // State
    multiplayerGames,
    activeMultiplayerGame,
    gameResult,
    incomingStakeProposal,

    // Getters
    isPlayer1,
    myHand,
    opponentHandCount,
    tableCards,
    isMyTurn,
    turnDeadline,
    trumpCard,
    trumpSuit,
    deckCount,
    myScore,
    opponentScore,
    isMatch,
    currentStake,
    myMarks,
    opponentMarks,

    // Actions
    handleGameEnd,
    resetState
  }
})
