import { defineStore } from 'pinia'
import { ref } from 'vue'
import { io } from 'socket.io-client'
import { useAuthStore } from './auth'
import { useGameStore } from './game'
import router from '@/router'

export const useSocketStore = defineStore('socket', () => {
  const socket = ref(null)
  const joined = ref(false)

  // Stores
  const authStore = useAuthStore()
  const gameStore = useGameStore()

  // --- 1. INICIALIZAÇÃO ---
  const init = () => {
    if (socket.value) return

    console.log('🔌 A iniciar ligação Socket.IO...')
    socket.value = io('http://127.0.0.1:8080', {
      auth: { token: authStore.token },
      transports: ['websocket'],
    })

    socket.value.on('connect', () => {
      console.log('✅ Socket Conectado! ID:', socket.value.id)
      joined.value = true
      emitJoin()
    })

    socket.value.on('disconnect', () => {
      console.log('❌ Socket Desconectado.')
      joined.value = false
    })

    socket.value.on('games', (gamesList) => {
      gameStore.multiplayerGames = gamesList
    })

    socket.value.on('game-created', (game) => {
      const myId = authStore.user?.id
      if (myId && (game.player1_user_id === myId || game.player1?.id === myId)) {
        gameStore.activeMultiplayerGame = game
      } else {
        const exists = gameStore.multiplayerGames.find((g) => g.id === game.id)
        if (!exists) {
          gameStore.multiplayerGames.push(game)
        }
      }
    })

    socket.value.on('game-removed', (gameId) => {
      gameStore.multiplayerGames = gameStore.multiplayerGames.filter((g) => g.id !== gameId)
      if (gameStore.activeMultiplayerGame?.id === gameId) {
        gameStore.activeMultiplayerGame = null
      }
    })

    // QUANDO O JOGO COMEÇA
    socket.value.on('game-start', (game) => {
      console.log('🚀 Jogo Começou!', game)
      gameStore.activeMultiplayerGame = game
      // 🔥 CORREÇÃO: Rota atualizada
      router.push('/game') 
    })

    socket.value.on('game-update', (game) => {
      gameStore.activeMultiplayerGame = game
    })
  }

  // --- 2. AÇÕES ---

  const emitJoin = () => {
    if (!socket.value) init()
    socket.value?.emit('get-games')
  }

  const createGame = (gameFromDB) => {
    if (!socket.value) return
    socket.value.emit('create-game', gameFromDB)
  }

  const joinGame = (gameId) => {
    if (!socket.value) return
    socket.value.emit('join-game', gameId)
  }

  const startGameEngine = (gameId, p1Id, p2Id, handSize) => {
    if (!socket.value) return
    console.log(`🏁 A pedir ao servidor para baralhar as cartas (${handSize || 3})...`)
    socket.value.emit('start-game-engine', { gameId, p1Id, p2Id, handSize })
  }

  const playCard = (gameId, card) => {
    if (!socket.value) return

    if (!authStore.user?.id) {
      console.error('Erro: Utilizador não identificado')
      return
    }

    socket.value.emit('play-card', {
      gameId,
      userId: authStore.user.id, 
      card,
    })
  }

  const resignGame = (gameId) => {
    if (!socket.value || !authStore.user?.id) return
    socket.value.emit('resign-game', { 
        gameId, 
        userId: authStore.user.id 
    })
  }

  const cancelGame = (gameId) => {
    if (!socket.value) return
    socket.value.emit('cancel-game', gameId)
    gameStore.activeMultiplayerGame = null
  }

  const disconnect = () => {
    if (socket.value) {
      socket.value.disconnect()
      socket.value = null
      joined.value = false
    }
    gameStore.activeMultiplayerGame = null
  }

  return {
    socket,
    joined,
    init,
    emitJoin,
    createGame,
    joinGame,
    startGameEngine,
    playCard,
    resignGame, 
    cancelGame,
    disconnect,
  }
})