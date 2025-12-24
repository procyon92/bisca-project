<template>
  <div class="h-[calc(100vh-64px)] bg-slate-100 font-sans text-slate-800 flex flex-col relative overflow-hidden">

    <div v-if="isLoading" class="flex-1 flex flex-col items-center justify-center">
      <div class="animate-spin rounded-full h-16 w-16 border-4 border-slate-200 border-t-indigo-600"></div>
      <p class="mt-4 text-slate-500 font-medium animate-pulse">A sincronizar tabuleiro...</p>
    </div>

    <div
      v-else-if="gameStatus === 'pending'"
      class="flex-1 flex flex-col items-center justify-center p-4 bg-slate-50 animate-in fade-in duration-500"
    >
      <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8 text-center relative overflow-hidden">
        <div class="absolute top-0 left-0 w-full h-2 bg-indigo-500 animate-pulse"></div>

        <div class="mx-auto bg-indigo-50 p-4 rounded-full w-24 h-24 flex items-center justify-center mb-6">
          <span class="text-5xl animate-bounce">⏳</span>
        </div>

        <h2 class="text-2xl font-bold text-slate-800 mb-2">À espera de oponente...</h2>
        <p class="text-slate-500 font-medium mb-1">
          Bisca de {{ game?.type || '?' }}
          <span v-if="game?.match_id" class="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full ml-2">PARTIDA</span>
        </p>
        <p class="text-xs text-slate-400 mb-8 font-mono">ID da Sala: #{{ game?.id }}</p>

        <button
          @click="quitGameAndGoLobby"
          class="w-full py-3 border-2 border-slate-100 hover:border-red-100 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors font-bold"
        >
          Cancelar e Voltar
        </button>
      </div>
    </div>

    <div v-else-if="gameStatus === 'playing' || gameStatus === 'ended'" class="flex-1 relative w-full h-full">

      <GameBoard
        :game="game"
        :myID="authStore.user?.id"
        :opponentName="opponentName"
        @play-card="handlePlayCard"
      />

      <MatchSetup
        v-if="isMatch && (showStakeModal || incomingProposal)"
        :current-stake="Number(game?.stake || 1)"
        :user-balance="Number(authStore.user?.coins_balance || 0)"
        :opponent-name="opponentName"
        :incoming-proposal="incomingProposal?.amount"
        @propose-stake="handleProposeStake"
        @accept-proposal="handleAnswerProposal(true)"
        @reject-proposal="handleAnswerProposal(false)"
        @close="showStakeModal = false"
        class="absolute inset-0 z-40"
      />

      <button
        v-if="isMatch && !showStakeModal && !incomingProposal && gameStatus === 'playing'"
        @click="showStakeModal = true"
        class="absolute top-24 right-4 md:right-8 bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-full shadow-lg z-30 transition-transform hover:scale-110"
        title="Aumentar Aposta"
      >
        <span class="text-xl">💰</span>
      </button>

    </div>

    <div v-else class="flex flex-col items-center justify-center min-h-[50vh] gap-4">
      <h1 class="text-xl font-bold text-slate-400">Estado de jogo desconhecido.</h1>
      <button @click="quitGameAndGoLobby" class="px-6 py-2 bg-slate-800 text-white rounded-lg">
        Voltar ao Lobby
      </button>
    </div>

    <Transition name="modal">
      <div
        v-if="gameResult"
        class="fixed inset-0 bg-slate-900/80 flex items-center justify-center z-100 backdrop-blur-sm p-4"
      >
        <div
          class="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden transform transition-all"
          :class="gameResult.isWinner ? 'ring-8 ring-yellow-400/30' : 'ring-8 ring-slate-600/30'"
        >
          <div class="p-8 text-center relative overflow-hidden" :class="gameResult.isWinner ? 'bg-yellow-50' : (gameResult.isDraw ? 'bg-slate-50' : 'bg-red-50')">
            <div class="text-7xl mb-4 filter drop-shadow-lg transform hover:scale-110 transition-transform duration-500 cursor-default">
              {{ gameResult.isWinner ? '🏆' : (gameResult.isDraw ? '🤝' : '💀') }}
            </div>

            <h2 class="text-4xl font-black uppercase tracking-widest mb-2"
               :class="gameResult.isWinner ? 'text-yellow-600' : (gameResult.isDraw ? 'text-slate-600' : 'text-red-700')">
              {{ gameResult.isWinner ? 'VITÓRIA!' : (gameResult.isDraw ? 'EMPATE' : 'DERROTA') }}
            </h2>

            <p class="font-bold text-lg opacity-75 text-slate-600">
              {{ gameResult.type }}
            </p>

            <div v-if="gameResult.earnedMarks > 0" class="mt-3 inline-flex items-center gap-2 bg-white/60 px-4 py-1 rounded-full border border-black/5 shadow-sm">
              <span class="text-yellow-600">⭐</span>
              <span class="font-bold text-slate-800">+{{ gameResult.earnedMarks }} Marcas</span>
            </div>

            <p v-if="gameResult.reason" class="text-xs text-red-500 font-bold mt-4 bg-red-100 px-2 py-1 rounded inline-block">
              {{ gameResult.reason }}
            </p>
          </div>

          <div class="grid grid-cols-2 divide-x divide-slate-100 border-t border-b border-slate-100 bg-white">
            <div class="p-6 text-center">
              <span class="block text-[10px] font-bold uppercase text-slate-400 mb-1 tracking-widest">Tu</span>
              <span class="text-4xl font-black" :class="gameResult.isWinner ? 'text-green-600' : 'text-slate-800'">
                {{ gameResult.myPoints }}
              </span>
            </div>
            <div class="p-6 text-center">
              <span class="block text-[10px] font-bold uppercase text-slate-400 mb-1 tracking-widest">{{ opponentName }}</span>
              <span class="text-4xl font-black" :class="!gameResult.isWinner && !gameResult.isDraw ? 'text-green-600' : 'text-slate-800'">
                {{ gameResult.opPoints }}
              </span>
            </div>
          </div>

          <div class="p-6 bg-white flex flex-col gap-3">
            <button
              @click="quitGameAndGoLobby"
              class="w-full py-4 rounded-xl text-lg font-bold shadow-lg transition-transform active:scale-[0.98] text-white"
              :class="gameResult.isWinner ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-slate-800 hover:bg-slate-900'"
            >
              Voltar ao Lobby
            </button>
          </div>
        </div>
      </div>
    </Transition>

  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '@/stores/game'
import { useAuthStore } from '@/stores/auth'
import socketService from '@/services/socket'

import GameBoard from '@/components/game/GameBoard.vue'
import MatchSetup from '@/components/game/MatchSetup.vue'

const router = useRouter()
const gameStore = useGameStore()
const authStore = useAuthStore()

const isLoading = ref(true)
const showStakeModal = ref(false)

// --- COMPUTED STATE ---

// Store usa 'activeMultiplayerGame' (consistência com store/game.js)
const game = computed(() => gameStore.activeMultiplayerGame)
const gameResult = computed(() => gameStore.gameResult)
const isMatch = computed(() => gameStore.isMatch)
const incomingProposal = computed(() => gameStore.incomingStakeProposal)

// Normalizar estado do jogo vindo do backend/socket
const gameStatus = computed(() => {
  const s = game.value?.status
  if (!s) return null

  // Mapear status do Laravel (Enum: 'Pending', 'PL', 'E', etc)
  const lower = s.toLowerCase()
  if (lower === 'pending' || lower === 'pe') return 'pending'
  if (lower === 'playing' || lower === 'pl') return 'playing'
  if (lower === 'ended' || lower === 'e' || lower === 'interrupted' || lower === 'i') return 'ended'

  return 'unknown'
})

const opponentName = computed(() => {
  if (!game.value) return 'Oponente'
  const myId = authStore.user?.id

  // Verificar se sou P1 ou P2 para pegar o nome do outro
  // Nota: o objeto user pode vir como 'player1' (objeto) ou precisar de lookup se só vier ID
  if (Number(game.value.player1_user_id) === Number(myId) || game.value.player1?.id === myId) {
    return game.value.player2?.nickname || game.value.player2?.name || 'A aguardar...'
  } else {
    return game.value.player1?.nickname || game.value.player1?.name || 'Criador'
  }
})

// --- ACTIONS ---

const handlePlayCard = (card) => {
  if (game.value?.id) {
    socketService.playCard(game.value.id, card)
  }
}

// Lógica de Apostas (Match)
const handleProposeStake = (amount) => {
  if (game.value?.id) {
    socketService.proposeStake(game.value.id, amount)
    showStakeModal.value = false // Fecha modal local, espera resposta
  }
}

const handleAnswerProposal = (accepted) => {
  if (game.value?.id) {
    socketService.answerProposal(game.value.id, accepted)
    // A store limpará o incomingProposal quando o socket receber confirmação
  }
}

const quitGameAndGoLobby = () => {
  // Se estiver Pendente, cancelamos no servidor
  if (gameStatus.value === 'pending' && game.value?.id) {
     socketService.cancelGame(game.value.id)
  }

  gameStore.resetState()
  router.push('/lobby')
}

// --- LIFECYCLE ---

onMounted(async () => {
  // 1. Garantir Socket
  socketService.init()

  // 2. Verificar se existe jogo na Store
  if (!gameStore.activeMultiplayerGame) {
    // 2a. Se não existe, o user pode ter feito F5.
    // Tentar recuperar pedindo ao servidor "qual o meu jogo atual?"
    // Como o socket.init() já faz 'join' e 'get-games', se o servidor enviar 'game-start' ou 'game-recover',
    // a store será populada. Vamos dar um pequeno delay.

    // Se após 2 segundos não houver jogo, voltamos ao lobby.
    setTimeout(() => {
        if (!gameStore.activeMultiplayerGame) {
            console.warn("Nenhum jogo ativo encontrado. A redirecionar...")
            router.replace('/lobby')
        } else {
            isLoading.value = false
        }
    }, 1500)
  } else {
    isLoading.value = false
  }
})

// Watch para fechar loadings quando o jogo chega
watch(
  () => gameStore.activeMultiplayerGame,
  (val) => {
    if (val) isLoading.value = false
  }
)

onUnmounted(() => {
  // Não fazemos resetState() aqui automaticamente para permitir F5,
  // mas idealmente limpamos se sairmos via navegação (botão Voltar)
})
</script>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
