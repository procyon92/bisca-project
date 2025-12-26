<template>
  <div class="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800">
    <div v-if="isLoading" class="flex-1 flex flex-col items-center justify-center">
      <div class="animate-spin rounded-full h-16 w-16 border-b-4 border-slate-600"></div>
      <p class="mt-4 text-slate-500 font-medium">A sincronizar tabuleiro...</p>
    </div>

    <div
      v-else-if="gameStatus === 'pending'"
      class="flex-1 flex flex-col items-center justify-center p-4"
    >
      <Card class="w-full max-w-md text-center shadow-xl border-dashed border-2 border-slate-300">
        <CardHeader>
          <div
            class="mx-auto bg-blue-100 p-4 rounded-full w-20 h-20 flex items-center justify-center mb-4 animate-pulse"
          >
            <span class="text-4xl">⏳</span>
          </div>
          <CardTitle class="text-2xl">À espera de oponente...</CardTitle>
          <CardDescription>Jogo #{{ game?.id }}</CardDescription>
        </CardHeader>
        <CardContent class="space-y-4">
          <p class="text-slate-600">Aguarda que alguém entre pelo Lobby.</p>
          <Button variant="outline" @click="quitGameAndGoLobby">Voltar ao Lobby</Button>
        </CardContent>
      </Card>
    </div>

    <div
      v-else-if="gameStatus === 'playing' || gameStatus === 'ended'"
      class="flex-1 flex flex-col"
    >
      <header
        class="bg-white border-b border-slate-200 px-6 py-3 shadow-sm flex items-center justify-between z-20 relative"
      >
        <div class="flex items-center gap-4">
          <div
            class="bg-slate-900 p-3 rounded-lg shadow-md flex items-center justify-center w-12 h-12"
          >
            <span
              class="text-2xl"
              :class="isRedSuit(safeGame.trumpSuit) ? 'text-red-500' : 'text-white'"
            >
              {{ getSuitIcon(safeGame.trumpSuit) }}
            </span>
          </div>
          <div>
            <h1 class="text-lg font-bold leading-none">Multiplayer Online</h1>
            <span class="text-xs text-slate-500 font-medium">
              Trunfo: <strong class="text-slate-700">{{ safeGame.trumpSuit }}</strong> • VS
              {{ opponentName }}
            </span>
          </div>
        </div>

        <div
          class="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 flex flex-col items-center"
        >
          <div
            class="flex items-center gap-3 px-4 py-1.5 rounded-full border shadow-sm transition-all duration-300 mb-2"
            :class="
              isMyTurn
                ? 'bg-green-50 text-green-700 border-green-200 ring-2 ring-green-100'
                : 'bg-orange-50 text-orange-700 border-orange-200'
            "
          >
            <span class="relative flex h-3 w-3">
              <span
                class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                :class="isMyTurn ? 'bg-green-400' : 'bg-orange-400'"
              ></span>
              <span
                class="relative inline-flex rounded-full h-3 w-3"
                :class="isMyTurn ? 'bg-green-500' : 'bg-orange-500'"
              ></span>
            </span>
            <span class="text-sm font-bold tracking-wide">
              {{ isMyTurn ? 'A TUA VEZ' : `Vez de ${opponentName}` }}
            </span>
          </div>
          <div class="w-32 h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              class="h-full transition-all duration-100 ease-linear"
              :class="timeLeft < 5 ? 'bg-red-500' : 'bg-blue-500'"
              :style="{ width: `${(timeLeft / 20) * 100}%` }"
            ></div>
          </div>
        </div>

        <div class="flex items-center gap-4">
          <Button
            variant="destructive"
            size="default"
            @click="resignGame"
            title="Desistir do Jogo"
            class="flex items-center gap-2"
          >
            <span>🏳️</span> Desistir
          </Button>
        </div>
      </header>

      <main class="flex-1 relative overflow-hidden flex flex-col items-center justify-center p-4">
        <div
          class="w-full max-w-7xl aspect-[16/9] bg-green-900 rounded-[3rem] border-8 border-[#3f2e22] shadow-2xl relative overflow-hidden isolate flex"
        >
          <div
            class="absolute inset-0 bg-[radial-gradient(circle_at_center,_#1a5d3a_0%,_#0f3923_100%)] z-[-1]"
          ></div>

          <div
            class="absolute inset-0 flex items-center justify-center pointer-events-none opacity-5 z-0"
          >
            <span class="text-[15rem] text-white">{{ getSuitIcon(safeGame.trumpSuit) }}</span>
          </div>

          <div class="w-full h-full grid grid-cols-12 relative z-10">
            <div class="col-span-9 flex flex-col justify-between h-full py-6 px-8 relative">
              <div class="flex justify-center">
                <div class="flex -space-x-8">
                  <div
                    v-for="(_, index) in enemyHandCount"
                    :key="index"
                    class="w-16 h-24 md:w-20 md:h-28 rounded-lg shadow-lg border-2 border-white bg-blue-900 relative"
                    :style="{ transform: `translateY(${index % 2 === 0 ? '0px' : '4px'})` }"
                  >
                    <img
                      :src="'/cards/semFace.png'"
                      class="w-full h-full object-cover rounded-md opacity-90 border border-white/20"
                    />
                  </div>
                </div>
              </div>

              <div
                class="flex-1 w-full flex flex-col items-center justify-center relative min-h-[200px]"
              >
                <div
                  v-if="safeGame.table.length === 0"
                  class="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <div
                    class="border-2 border-dashed border-white/10 rounded-xl w-40 h-28 flex items-center justify-center"
                  >
                    <span class="text-white/10 text-xs font-bold uppercase tracking-widest"
                      >Mesa</span
                    >
                  </div>
                </div>

                <div class="flex items-center justify-center gap-6 relative z-10">
                  <div class="relative flex items-center justify-center">
                    <Transition name="pop">
                      <div v-if="opponentPlayedCard" class="relative">
                        <span
                          class="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full text-[10px] font-bold bg-orange-500 text-white px-2 py-0.5 rounded shadow-sm z-20 whitespace-nowrap"
                        >
                          {{ getPlayerName(opponentPlayedCard.playedBy) }}
                        </span>

                        <img
                          :src="getCardImagePath(opponentPlayedCard.card)"
                          class="h-36 md:h-44 w-auto object-contain rounded-lg shadow-2xl border border-black/10 transform rotate-6"
                        />
                      </div>
                    </Transition>
                  </div>

                  <div class="relative flex items-center justify-center">
                    <Transition name="pop">
                      <div v-if="myPlayedCard" class="relative">
                        <span
                          class="absolute -bottom-2 left-1/2 -translate-x-1/2 translate-y-full text-[10px] font-bold bg-green-600 text-white px-2 py-0.5 rounded shadow-sm z-20"
                        >
                          TU
                        </span>
                        <img
                          :src="getCardImagePath(myPlayedCard.card)"
                          class="h-36 md:h-44 w-auto object-contain rounded-lg shadow-2xl border border-black/10 transform -rotate-3"
                        />
                      </div>
                    </Transition>
                  </div>
                </div>
              </div>

              <div class="flex justify-center w-full px-4">
                <div
                  class="flex -space-x-10 md:-space-x-12 hover:space-x-[-2rem] transition-all duration-500 ease-out py-4"
                >
                  <div
                    v-if="myHand.length === 0 && gameStatus === 'playing'"
                    class="text-white bg-red-500/50 p-2 rounded"
                  >
                    ⚠️ A aguardar cartas do servidor...
                  </div>
                  <div
                    v-for="(card, index) in myHand"
                    :key="card.id || index"
                    @click="playCard(card)"
                    class="relative transition-all duration-300 ease-out transform origin-bottom hover:-translate-y-10 hover:scale-110 hover:z-20 hover:rotate-0"
                    :style="{
                      zIndex: index,
                      transform: `rotate(${(index - (myHand.length - 1) / 2) * 3}deg)`,
                    }"
                    :class="
                      isMyTurn ? 'cursor-pointer' : 'cursor-not-allowed opacity-80 brightness-75'
                    "
                  >
                    <img
                      :src="getCardImagePath(card)"
                      class="h-32 md:h-48 w-auto object-contain rounded-xl shadow-lg bg-white border border-slate-200"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div
              class="col-span-3 border-l border-white/10 bg-black/10 backdrop-blur-sm flex flex-col items-center justify-center py-8"
            >
              <div class="relative w-24 h-32 flex items-center justify-center scale-110">
                <div
                  v-if="safeGame.trumpCard && safeGame.deck.length > 0"
                  class="absolute inset-0 flex items-center justify-center z-0 transform -translate-x-12 rotate-90 transition-transform duration-500"
                >
                  <img
                    :src="getCardImagePath(safeGame.trumpCard)"
                    class="w-20 h-auto rounded-lg shadow-md brightness-90 border-2 border-white"
                  />
                </div>
                <div
                  v-if="safeGame.deck.length > 0"
                  class="relative z-10 w-full h-full rounded-lg shadow-xl flex items-center justify-center"
                >
                  <img
                    :src="'/cards/semFace.png'"
                    class="w-full h-full object-cover rounded-lg border-2 border-white"
                  />
                </div>
                <div
                  v-else
                  class="w-full h-full border-2 border-dashed border-white/20 rounded-lg flex items-center justify-center z-10 bg-green-900/50"
                >
                  <span class="text-[10px] text-white/30 font-bold uppercase text-center">Fim</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>

    <div v-else class="flex flex-col items-center justify-center min-h-screen p-10 gap-4">
      <h1 class="text-xl font-bold text-red-500">Estado Desconhecido</h1>
      <div class="bg-white p-4 rounded shadow text-left text-sm">
        <p><strong>ID Jogo:</strong> {{ game?.id }}</p>
        <p><strong>Status API:</strong> {{ game?.status || 'N/A' }}</p>
        <p><strong>Status Calculado:</strong> {{ gameStatus || 'N/A' }}</p>
      </div>
      <div class="flex gap-4">
        <Button @click="fetchGameDetails" class="bg-blue-600 text-white"
          >🔄 Tentar Novamente</Button
        >
        <Button variant="outline" @click="quitGameAndGoLobby">Sair para o Lobby</Button>
      </div>
    </div>

    <div
      v-if="showGameOverModal"
      class="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm animate-in fade-in duration-500"
    >
      <Card
        class="w-full max-w-md text-center border-4 transform scale-110 shadow-2xl relative overflow-hidden"
        :class="isWinner ? 'border-yellow-400 bg-yellow-50' : 'border-slate-600 bg-slate-100'"
      >
        <div
          v-if="isWinner"
          class="absolute inset-0 pointer-events-none opacity-20 bg-yellow-200"
        ></div>
        <CardHeader>
          <div class="text-7xl mb-4 animate-bounce filter drop-shadow-lg">
            {{ isWinner ? '🏆' : '💀' }}
          </div>
          <CardTitle
            class="text-4xl font-black uppercase tracking-widest"
            :class="isWinner ? 'text-yellow-600' : 'text-slate-600'"
            >{{ winnerMessage }}</CardTitle
          >
          <CardDescription class="text-lg mt-4 bg-white/50 p-4 rounded-xl border">
            Pontuação Final: <span class="font-bold">{{ myScore }}</span> -
            <span class="font-bold">{{ opponentScore }}</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            class="w-full py-6 text-lg font-bold shadow-lg transition-all hover:scale-105"
            :class="
              isWinner
                ? 'bg-yellow-500 hover:bg-yellow-600 text-white'
                : 'bg-slate-700 hover:bg-slate-800 text-white'
            "
            @click="quitGameAndGoLobby"
          >
            Voltar ao Lobby
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '@/stores/game'
import { useAuthStore } from '@/stores/auth'
import { useSocketStore } from '@/stores/socket'
import { useAPIStore } from '@/stores/api'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'

const router = useRouter()
const gameStore = useGameStore()
const authStore = useAuthStore()
const socketStore = useSocketStore()
const apiStore = useAPIStore()

const showGameOverModal = ref(false)
const winnerMessage = ref('')
const isWinner = ref(false)
const isLoading = ref(true)

const timeLeft = ref(20)
let timerInterval = null

// --- COMPUTEDS ---
const game = computed(() => gameStore.activeMultiplayerGame)

const gameStatus = computed(() => {
  const s = game.value?.status?.toLowerCase()
  if (!s) return null
  if (['pe', 'pending'].includes(s)) return 'pending'
  if (['pl', 'playing'].includes(s)) return 'playing'
  if (['e', 'ended', 'i', 'interrupted'].includes(s)) return 'ended'
  return s
})

const myID = computed(() => authStore.user?.id)
const amIPlayer1 = computed(() => Number(game.value?.player1_user_id) === Number(myID.value))

// 🔥 NOVA FUNÇÃO: Obtém o nome baseado no ID, procurando nos objetos player1/player2
const getPlayerName = (userId) => {
  if (!game.value) return '...'
  if (Number(userId) === Number(myID.value)) return 'TU'

  const p1 = game.value.player1
  const p2 = game.value.player2

  if (p1 && Number(p1.id) === Number(userId)) return p1.nickname || p1.name
  if (p2 && Number(p2.id) === Number(userId)) return p2.nickname || p2.name

  // Fallback se não encontrar os objetos
  return `Jogador #${userId}`
}

const opponentName = computed(() => {
  if (!game.value) return 'Oponente'
  const p1 = game.value.player1
  const p2 = game.value.player2

  if (amIPlayer1.value) return p2?.nickname || p2?.name || `Jogador #${game.value.player2_user_id}`
  return p1?.nickname || p1?.name || `Jogador #${game.value.player1_user_id}`
})

const myScore = computed(() => {
  if (!game.value) return 0
  return amIPlayer1.value ? game.value.player1_points || 0 : game.value.player2_points || 0
})

const opponentScore = computed(() => {
  if (!game.value) return 0
  return amIPlayer1.value ? game.value.player2_points || 0 : game.value.player1_points || 0
})

const safeGame = computed(() => {
  const g = game.value || {}
  return {
    trumpSuit: g.trumpSuit || 'Copas',
    trumpCard: g.trumpCard || { rank: 'A', suit: 'Copas' },
    deck: g.deck || new Array(30).fill(null),
    table: g.table || [],
  }
})

const myHand = computed(() => {
  if (!game.value) return []
  const p1Hand = game.value.player1Hand || []
  const p2Hand = game.value.player2Hand || []
  return amIPlayer1.value ? p1Hand : p2Hand
})

const enemyHandCount = computed(() => {
  if (!game.value) return 0
  const p1Hand = game.value.player1Hand || []
  const p2Hand = game.value.player2Hand || []
  return amIPlayer1.value ? p2Hand.length : p1Hand.length
})

const myPlayedCard = computed(() => safeGame.value.table.find((c) => c.playedBy === myID.value))
const opponentPlayedCard = computed(() =>
  safeGame.value.table.find((c) => c.playedBy !== myID.value),
)
const isMyTurn = computed(() => game.value?.currentTurn === myID.value)

// --- ACTIONS ---
const playCard = (card) => {
  if (!isMyTurn.value) return
  if (game.value?.id) {
    socketStore.playCard(game.value.id, card)
  }
}

const resignGame = () => {
  if (!game.value?.id || !myID.value) return
  if (!confirm('Tens a certeza que queres desistir? O oponente ganhará o jogo.')) return
  socketStore.resignGame(game.value.id)
}

watch(
  () => game.value?.turnDeadline,
  (newDeadline) => {
    if (newDeadline) startVisualTimer(newDeadline)
  },
)

watch(gameStatus, (newStatus) => {
  if (newStatus === 'playing') fetchGameDetails()
})

const startVisualTimer = (deadline) => {
  if (timerInterval) clearInterval(timerInterval)
  timerInterval = setInterval(() => {
    const now = Date.now()
    const remaining = Math.max(0, Math.ceil((deadline - now) / 1000))
    timeLeft.value = remaining
    if (remaining <= 0) clearInterval(timerInterval)
  }, 100)
}

const getSuitIcon = (suit) => {
  const icons = { Copas: '♥', Ouros: '♦', Espadas: '♠', Paus: '♣' }
  return icons[suit] || '?'
}
const isRedSuit = (suit) => suit === 'Copas' || suit === 'Ouros'

const getCardImagePath = (card) => {
  if (!card) return '/cards/semFace.png'
  const suitMap = { Copas: 'c', Ouros: 'o', Espadas: 'e', Paus: 'p' }
  const rankMap = {
    A: '1',
    2: '2',
    3: '3',
    4: '4',
    5: '5',
    6: '6',
    7: '7',
    Q: '12',
    J: '11',
    K: '13',
  }
  if (!suitMap[card.suit] || !rankMap[card.rank]) return '/cards/semFace.png'
  return `/cards/${suitMap[card.suit]}${rankMap[card.rank]}.png`
}

const fetchGameDetails = async () => {
  if (!game.value?.id) return
  try {
    const response = await apiStore.get(`games/${game.value.id}`)
    const gameData = response.data.data || response.data

    gameStore.activeMultiplayerGame = {
      ...gameStore.activeMultiplayerGame,
      ...gameData,
      status: gameStore.activeMultiplayerGame?.status || gameData.status,
    }
  } catch (e) {
    console.error('❌ Erro API:', e)
  } finally {
    isLoading.value = false
  }
}

const quitGameAndGoLobby = () => {
  gameStore.activeMultiplayerGame = null
  sessionStorage.removeItem('currentGameId')
  router.push('/lobby')
}

onMounted(async () => {
  let gameId = gameStore.activeMultiplayerGame?.id

  if (!gameId) {
    gameId = sessionStorage.getItem('currentGameId')
    if (gameId) {
      gameStore.activeMultiplayerGame = { id: Number(gameId) }
    }
  }

  if (!gameId) {
    router.push('/lobby')
    return
  }

  // 1. Pedir dados ricos à API (nomes, fotos)
  await fetchGameDetails()

  // 2. Conectar ao Socket (dados rápidos)
  socketStore.joinGame(gameId)

  // 3. Listener protegido
  socketStore.socket.on('game-update', (updatedGame) => {
    // 🔥 TRUQUE: Preservar os nomes que vieram da API
    // Se o socket mandar player1 undefined, usamos o que já tínhamos
    const currentP1 = gameStore.activeMultiplayerGame?.player1
    const currentP2 = gameStore.activeMultiplayerGame?.player2

    gameStore.activeMultiplayerGame = {
      ...gameStore.activeMultiplayerGame,
      ...updatedGame,
      player1: updatedGame.player1 || currentP1, // Se o socket não traz, mantém o antigo
      player2: updatedGame.player2 || currentP2,
    }
  })

  socketStore.socket.on('game-error', (msg) => {
    alert('Erro no jogo: ' + msg)
  })

  socketStore.socket.on('game-start', (gameState) => {
    gameStore.activeMultiplayerGame = { ...gameStore.activeMultiplayerGame, ...gameState }
    fetchGameDetails() // Buscar nomes de novo por segurança
  })

  socketStore.socket.on('game-ended', async (result) => {
    showGameOverModal.value = true
    sessionStorage.removeItem('currentGameId')

    if (result.reason === 'Timeout') {
      winnerMessage.value =
        Number(result.winnerId) === Number(myID.value)
          ? 'Oponente Excedeu o Tempo! ⚡'
          : 'Tempo Esgotado! 🐢'
      isWinner.value = Number(result.winnerId) === Number(myID.value)
    } else if (result.reason === 'Resignation') {
      winnerMessage.value =
        Number(result.winnerId) === Number(myID.value)
          ? 'Oponente Desistiu! 🎉'
          : 'Desististe do Jogo 🏳️'
      isWinner.value = Number(result.winnerId) === Number(myID.value)
    } else {
      if (result.winnerId === 'Draw') {
        winnerMessage.value = 'Empate! 🤝'
        isWinner.value = false
      } else if (Number(result.winnerId) === Number(myID.value)) {
        winnerMessage.value = 'VITÓRIA! 🏆'
        isWinner.value = true
      } else {
        winnerMessage.value = 'Derrota... 😢'
        isWinner.value = false
      }
    }

    if (isWinner.value) await finalizeGameInAPI(result)
  })
})

onUnmounted(() => {
  if (timerInterval) clearInterval(timerInterval)
  socketStore.socket.off('game-update')
  socketStore.socket.off('game-start')
  socketStore.socket.off('game-ended')
  socketStore.socket.off('game-error')
})

const finalizeGameInAPI = async (result) => {
  if (!game.value?.id) return
  try {
    const payload = {
      status: 'Ended',
      winner_user_id: result.winnerId,
      player1_points: result.p1Points,
      player2_points: result.p2Points,
      loser_user_id:
        Number(result.winnerId) === Number(game.value.player1_user_id)
          ? game.value.player2_user_id
          : game.value.player1_user_id,
    }
    await apiStore.put(`games/${game.value.id}`, payload)
    authStore.refreshUser()
  } catch (error) {
    console.error('API Error:', error)
  }
}
</script>

<style scoped>
.pop-enter-active {
  animation: pop-in 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.pop-leave-active {
  transition: all 0.3s ease;
}
.pop-leave-to {
  opacity: 0;
  transform: scale(0.5);
}
@keyframes pop-in {
  0% {
    opacity: 0;
    transform: scale(0.5) translateY(20px);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}
</style>