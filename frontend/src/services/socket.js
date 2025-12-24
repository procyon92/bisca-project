import { io } from 'socket.io-client'
import { useAuthStore } from '@/stores/auth'
import { useGameStore } from '@/stores/game'
import { useToastStore } from '@/stores/toast'

// Adjust if your Node server runs on a different port
const SERVER_URL = 'http://localhost:8080'

class SocketService {
  constructor() {
    this.socket = null
  }

  // --- 1. INITIALIZATION ---
  init() {
    const authStore = useAuthStore()
    const gameStore = useGameStore()
    const toastStore = useToastStore()

    if (this.socket) return // Prevent multiple connections

    console.log('🔌 Connecting to WebSocket Server...')

    this.socket = io(SERVER_URL, {
      transports: ['websocket'],
      reconnectionAttempts: 5,
      autoConnect: true
    })

    // --- CONNECTION EVENTS ---

    this.socket.on('connect', () => {
      console.log('✅ Socket Connected! ID:', this.socket.id)

      // Identify the user immediately upon connection
      if (authStore.user) {
        this.socket.emit('join', {
          id: authStore.user.id,
          name: authStore.user.name,
          nickname: authStore.user.nickname,
          photo: authStore.user.photo_avatar_filename
        })
      }

      // Refresh Lobby
      this.emitGetGames()
    })

    this.socket.on('disconnect', (reason) => {
      console.warn('❌ Socket Disconnected:', reason)
    })

    this.socket.on('connect_error', (err) => {
      console.error('Socket Connection Error:', err)
      // Only show toast if it's not a manual disconnect
      if (this.socket?.active) {
        toastStore.showError('Erro de conexão ao servidor de jogo.')
      }
    })

    // --- LOBBY EVENTS ---

    this.socket.on('games', (gamesList) => {
      gameStore.multiplayerGames = gamesList
    })

    // --- GAMEPLAY EVENTS ---

    this.socket.on('game-start', (game) => {
      console.log('🚀 Game Started!', game)
      gameStore.activeMultiplayerGame = game
      toastStore.showSuccess('O jogo começou!')
    })

    // Main Game Loop Update (Cards, Turn, Points)
    this.socket.on('game-update', (game) => {
      gameStore.activeMultiplayerGame = game
    })

    // Game Ended (Win/Loss/Draw)
    this.socket.on('game-ended', (results) => {
      console.log('🏁 Game Ended', results)
      gameStore.handleGameEnd(results)
    })

    // --- MATCH NEGOTIATION EVENTS (Stake & Ready) ---

    // Opponent proposed a stake raise
    this.socket.on('stake-proposed', (payload) => {
      // payload: { proposedBy, amount }
      gameStore.incomingStakeProposal = payload
      toastStore.showInfo(`O oponente propôs subir a aposta para ${payload.amount} moedas.`)
    })

    this.socket.on('stake-updated', (newStake) => {
      // Stake accepted and updated
      if (gameStore.activeMultiplayerGame) {
        gameStore.activeMultiplayerGame.stake = newStake
      }
      gameStore.incomingStakeProposal = null // Clear modal
      toastStore.showSuccess(`Aposta atualizada para ${newStake} moedas!`)
    })

    // --- ERRORS ---
    this.socket.on('game-error', (message) => {
      console.error('Game Error:', message)
      toastStore.showError(message)
    })
  }

  // --- 2. ACTIONS (Client -> Server) ---

  // LOBBY
  emitGetGames() {
    this.socket?.emit('get-games')
  }

  createGame(options) {
    // options: { type: '3'|'9', mode: 'single'|'multi', match: boolean }
    if (!this.socket) return
    this.socket.emit('create-game', options)
  }

  joinGame(gameId) {
    if (!this.socket) return
    this.socket.emit('join-game', gameId)
  }

  cancelGame(gameId) {
    if (!this.socket) return
    this.socket.emit('cancel-game', gameId)
    useGameStore().activeMultiplayerGame = null
  }

  // GAMEPLAY
  playCard(gameId, card) {
    if (!this.socket) return
    this.socket.emit('play-card', gameId, card)
  }

  // MATCH SETUP (Negotiation)
  proposeStake(gameId, amount) {
    if (!this.socket) return
    this.socket.emit('propose-stake', { gameId, amount })
  }

  answerProposal(gameId, accepted) {
    if (!this.socket) return
    // accepted: true (accept) | false (reject)
    this.socket.emit('answer-proposal', { gameId, accepted })
  }

  playerReady(gameId) {
    if (!this.socket) return
    this.socket.emit('player-ready', gameId)
  }

  // UTILS
  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }
}

export default new SocketService()
