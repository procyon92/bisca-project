import { defineStore } from 'pinia'
import { inject, ref } from 'vue'
import { useAuthStore } from './auth'
import { useGameStore } from './game'
import router from '@/router'

export const useSocketStore = defineStore('socket', () => {
  const socket = inject('socket')
  const authStore = useAuthStore()
  const gameStore = useGameStore()

  const joined = ref(false)

  const emitJoin = () => {
    if (joined.value) return
    if (!authStore.user) return
    socket.emit('join', authStore.user)
    joined.value = true
    socket.emit('get-games')
  }

  const createGame = (difficulty) => socket.emit('create-game', difficulty)
  const joinGame = (gameId) => socket.emit('join-game', gameId)
  const playCard = (gameId, card) => socket.emit('play-card', gameId, card)

  // --- FUNÇÃO QUE PODIA FALTAR ---
  const cancelGame = (gameId) => {
    socket.emit('cancel-game', gameId)
    gameStore.activeMultiplayerGame = null
  }
  // -------------------------------

  const leaveGame = (gameId) => {
    gameStore.activeMultiplayerGame = null
  }

  const initSocket = () => {
    socket.off('connect')
    socket.off('disconnect')
    socket.off('games')
    socket.off('game-created')
    socket.off('game-start')
    socket.off('game-update')

    socket.on('connect', () => {
      if (authStore.isLoggedIn) emitJoin()
    })
    socket.on('disconnect', () => {
      joined.value = false
    })

    socket.on('games', (gamesList) => {
      gameStore.setMultiplayerGames(gamesList)
    })

    socket.on('game-created', (game) => {
      gameStore.activeMultiplayerGame = game
      router.push('/game/multiplayer')
    })

    socket.on('game-start', (game) => {
      gameStore.activeMultiplayerGame = game
      if (router.currentRoute.value.name !== 'multiplayer-game') {
        router.push('/game/multiplayer')
      }
    })

    socket.on('game-update', (game) => {
      gameStore.activeMultiplayerGame = game
    })
  }

  return {
    joined,
    initSocket,
    emitJoin,
    createGame,
    joinGame,
    playCard,
    leaveGame,
    cancelGame, // <--- EXPORTAR AQUI
  }
})
