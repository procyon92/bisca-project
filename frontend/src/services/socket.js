import { io } from 'socket.io-client'
import { useAuthStore } from '@/stores/auth'
import { useGameStore } from '@/stores/game'
import { useToastStore } from '@/stores/toast'

const SERVER_URL = import.meta.env.VITE_WS_URL || 'http://localhost:8080'

/**
 * G3/G4: Serviço central de WebSockets.
 * Gere a comunicação bidirecional entre o cliente Vue e o servidor Node.js.
 */
class SocketService {
  constructor() {
    this.socket = null
    this.authStore = null
    this.gameStore = null
    this.toastStore = null
  }

  // --- 1. INICIALIZAÇÃO E LISTENERS ---

  init() {
    this.authStore = useAuthStore()
    this.gameStore = useGameStore()
    this.toastStore = useToastStore()

    if (this.socket) return

    // Prepara o token (se existir) para autenticação no Node.js
    const token = localStorage.getItem('token') || null

    this.socket = io(SERVER_URL, {
      transports: ['websocket'],
      reconnectionAttempts: 10,
      autoConnect: true,
      auth: {
        token: token // Envia o token no handshake inicial
      }
    })

    // --- EVENTOS DE LIGAÇÃO ---

    this.socket.on('connect', () => {
      console.log('🔌 Ligado ao servidor:', this.socket.id)
      this.identifyUser()
      this.emitGetGames()
    })

    this.socket.on('reconnect', () => {
      console.log('🔄 Relidago ao servidor')
      this.identifyUser()
    })

    this.socket.on('connect_error', (error) => {
      console.error('❌ Erro de ligação:', error.message)
      if (error.message === 'unauthorized') {
        this.toastStore.showError('Sessão expirada. Por favor, faça login novamente.')
        // Opcional: logout automático aqui
      } else if (this.socket?.active === false) {
        // Apenas mostra erro se não estiver a tentar reconectar
        // this.toastStore.showError('Ligação ao servidor perdida.')
      }
    })

    // --- LOBBY & SALAS ---

    this.socket.on('games', (list) => {
      this.gameStore.multiplayerGames = list
    })

    this.socket.on('game-created', (game) => {
      this.gameStore.activeMultiplayerGame = game
    })

    // --- CICLO DE JOGO (G3/G4) ---

    this.socket.on('game-start', (game) => {
      // Usa a Action centralizada para garantir consistência
      this.gameStore.updateGame(game)

      const isSingle = game.mode === 'single'
      console.log(isSingle ? '🎮 Jogo Singleplayer iniciado!' : '⚔️ Jogo Multiplayer iniciado!')
    })

    this.socket.on('game-update', (game) => {
      // Só atualiza se for o jogo ativo na store
      if (this.gameStore.activeMultiplayerGame?.id === game.id) {

        // CORREÇÃO CRÍTICA: Passamos o objeto completo para a store.
        // A store agora trata do 'turnDeadline', 'stakeTurnPlayerId', etc.
        this.gameStore.updateGame(game)

        // Limpa estados temporários de proposta se já foi resolvida
        if (!game.pendingStake) {
          this.gameStore.incomingStakeProposal = null
        }
      }
    })

    /**
     * G3: Receber uma proposta de aumento do oponente.
     */
    this.socket.on('stake-proposal', (data) => {
      this.gameStore.incomingStakeProposal = data
      this.toastStore.showInfo(`${data.proposer} propôs aumentar a aposta para ${data.amount}!`)
    })

    /**
     * G4: Fim de Jogo.
     * Recebe o objeto completo e deixa a Store processar a lógica de vitória/derrota.
     */
    this.socket.on('game-over', (game) => {
      if (this.gameStore.activeMultiplayerGame?.id !== game.id) return

      // Passamos o objeto 'game' diretamente. A Store handleGameEnd foi atualizada para lidar com isso.
      this.gameStore.handleGameEnd(game)
    })

    this.socket.on('game-error', (msg) => {
      this.toastStore.showError(msg)
    })
  }

  // --- 2. MÉTODOS DE EMISSÃO (SENDERS) ---

  identifyUser() {
    const user = this.authStore?.user
    const payload = user
      ? { id: user.id, nickname: user.nickname, type: user.type }
      : { id: `anon-${this.socket.id}`, nickname: 'Convidado', type: 'P' }

    this.socket.emit('join', payload)
  }

  emitGetGames() {
    this.socket?.emit('get-games')
  }

  createGame(options) {
    if (!this.socket?.connected) {
        this.toastStore.showError('Sem ligação ao servidor de jogo.')
        return
    }

    const payload = {
      ...options,
      mode: options.mode || 'multi',
      isMatch: !!options.isMatch,
      stake: options.isMatch ? (options.stake || 3) : 2,
    }
    this.socket.emit('create-game', payload)
  }

  joinGame(gameId) {
    if (!this.socket?.connected) return
    this.socket.emit('join-game', gameId)
  }

  proposeStake(gameId, amount) {
    this.socket?.emit('propose-stake', { gameId, amount })
  }

  answerProposal(gameId, accepted) {
    this.socket?.emit('answer-stake-proposal', { gameId, accepted })
  }

  emitReady(gameId) {
    this.socket?.emit('player-ready', { gameId })
  }

  playCard(gameId, cardId) {
    this.socket?.emit('play-card', { gameId, cardId })
  }

  cancelGame(gameId) {
    if (this.socket?.connected) {
      this.socket.emit('cancel-game', gameId);
    }
  }

  /**
   * Desistir do jogo (Derrota imediata).
   */
  resignGame(gameId) {
    if (this.socket?.connected) {
        this.socket.emit('resign-game', gameId)
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }
}

export default new SocketService()
