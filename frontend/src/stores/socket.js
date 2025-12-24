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
    // Evita duplicar conexões
    if (socket.value) return

    console.log('🔌 A iniciar ligação Socket.IO...')

    // Conexão forçada ao IP local e porta 8080
    socket.value = io('http://127.0.0.1:8080', {
      auth: { token: authStore.token },
      transports: ['websocket'],
    })

    // --- LISTENERS (Ouvir o Servidor) ---

    socket.value.on('connect', () => {
      console.log('✅ Socket Conectado! ID:', socket.value.id)
      joined.value = true
      emitJoin()
    })

    socket.value.on('disconnect', () => {
      console.log('❌ Socket Desconectado.')
      joined.value = false
    })

    socket.value.on('connect_error', (err) => {
      console.error('Socket Erro de Conexão:', err.message)
    })

    // A: Receber Lista de Jogos Completa (Backup da API)
    socket.value.on('games', (gamesList) => {
      gameStore.multiplayerGames = gamesList
    })

    // B: Jogo Criado (A LÓGICA CRUCIAL ESTÁ AQUI)
    socket.value.on('game-created', (game) => {
      console.log('✨ Sala criada recebida via Socket:', game)

      // Verifica se fui EU que criei este jogo
      const myId = authStore.user?.id

      if (myId && game.player1_user_id === myId) {
        // Se fui eu, defino como jogo ativo (mostra o loading "A aguardar...")
        gameStore.activeMultiplayerGame = game
      } else {
        // Se foi outro, adiciono à lista de disponíveis
        // (Verifica se já existe para evitar duplicados)
        const exists = gameStore.multiplayerGames.find((g) => g.id === game.id)
        if (!exists) {
          gameStore.multiplayerGames.push(game) // Adiciona ao fim da lista (ou unshift para o início)
        }
      }
    })

    // C: Jogo Removido/Cancelado
    socket.value.on('game-removed', (gameId) => {
      // Remove da lista visualmente
      gameStore.multiplayerGames = gameStore.multiplayerGames.filter((g) => g.id !== gameId)

      // Se eu estava nesse jogo (ex: à espera), limpo o meu estado
      if (gameStore.activeMultiplayerGame?.id === gameId) {
        gameStore.activeMultiplayerGame = null
        // Opcional: Avisar o user que a sala foi cancelada
        // alert('A sala foi cancelada.')
      }
    })

    // D: O Jogo COMEÇOU (Alguém entrou na sala)
    socket.value.on('game-start', (game) => {
      console.log('🚀 Jogo Começou! A entrar na sala...', game)

      // Atualiza o estado
      gameStore.activeMultiplayerGame = game

      // Redireciona ambos os jogadores para o tabuleiro
      router.push('/game/multiplayer')
    })

    // E: Atualização de Jogo (Cartas jogadas, turnos, etc.)
    socket.value.on('game-update', (game) => {
      gameStore.activeMultiplayerGame = game
    })

    // F: Erros genéricos do socket
    socket.value.on('error', (msg) => {
      console.error('Socket Erro:', msg)
    })
  }

  // --- 2. AÇÕES (Enviar para o Servidor) ---

  // Pedir a lista de jogos (Join Lobby)
  const emitJoin = () => {
    if (!socket.value) init()
    socket.value?.emit('get-games')
  }

  // Enviar jogo criado (Recebe o objeto vindo da API Laravel)
  const createGame = (gameFromDB) => {
    if (!socket.value) return
    socket.value.emit('create-game', gameFromDB)
  }

  // Juntar a um jogo existente
  const joinGame = (gameId) => {
    if (!socket.value) return
    socket.value.emit('join-game', gameId)
  }

  // Jogar uma carta
  const playCard = (gameId, card) => {
    if (!socket.value) return
    socket.value.emit('play-card', gameId, card)
  }

  // Cancelar jogo (enquanto está no lobby)
  const cancelGame = (gameId) => {
    if (!socket.value) return
    socket.value.emit('cancel-game', gameId)
    // Limpa o estado local
    gameStore.activeMultiplayerGame = null
  }

  // Sair do jogo / Desconectar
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
    playCard,
    cancelGame,
    disconnect,
  }
})