import { defineStore } from 'pinia'
import { inject, ref } from 'vue'
import { useAuthStore } from './auth'
import { useGameStore } from './game'
import { useRouter } from 'vue-router'

export const useSocketStore = defineStore('socket', () => {
  const socket = inject('socket')
  const authStore = useAuthStore()
  const gameStore = useGameStore()
  const router = useRouter()
  const joined = ref(false)

  // Emitir evento de "join" para o servidor
  const emitJoin = () => {
    if (joined.value) return
    if (!authStore.user) return
    console.log('[Socket] Joining as', authStore.user.nickname)
    socket.emit('join', authStore.user)
    joined.value = true

    // Assim que entramos, pedimos a lista de jogos
    socket.emit('get-games')
  }

  const createGame = (difficulty) => {
    socket.emit('create-game', difficulty)
  }

  const joinGame = (gameId) => {
    socket.emit('join-game', gameId)
  }

  const playCard = (gameId, card) => {
    console.log('[Socket] A jogar carta:', card)
    socket.emit('play-card', gameId, card)
  }

  // Inicializa os listeners (chamado no App.vue)
  const initSocket = () => {
    socket.on('connect', () => {
      console.log(`[Socket] Conectado (ID: ${socket.id})`)
      // Se já estiver logado, faz join automático
      if (authStore.isLoggedIn) {
        emitJoin()
      }
    })

    const createGame = (difficulty) => {
      socket.emit('create-game', difficulty)
    }

    const joinGame = (gameId) => {
      socket.emit('join-game', gameId)
    }

    const initSocket = () => {
      socket.on('connect', () => {
        console.log(`[Socket] Conectado (ID: ${socket.id})`)
        if (authStore.isLoggedIn) emitJoin()
      })

      socket.on('disconnect', () => {
        console.log('[Socket] Desconectado')
        joined.value = false
      })
    }

    socket.on('game-update', (game) => {
      console.log('[Socket] Jogo atualizado:', game)
      gameStore.activeMultiplayerGame = game
    })

    // --- LISTENERS MULTIPLAYER ---

    // Receber lista de jogos do servidor
    socket.on('games', (gamesList) => {
      console.log('[Socket] Lista de jogos recebida:', gamesList)
      gameStore.setMultiplayerGames(gamesList)
    })

    // O jogo começou! (Para o criador e para quem entrou)
    socket.on('game-start', (game) => {
      console.log('[Socket] O jogo começou! A mudar de página...', game)
      gameStore.activeMultiplayerGame = game
      router.push('/game/multiplayer')
    })

    socket.on('game-created', (game) => {
      console.log('[Socket] Jogo criado com sucesso!', game)
      gameStore.activeMultiplayerGame = game
      router.push('/game/multiplayer')
    })
  }

  return {
    joined,
    emitJoin,
    createGame,
    joinGame,
    playCard,
    initSocket,
  }
})
