<template>
  <div class="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800">
    <div
      v-if="gameStatus === 'pending'"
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
          <CardDescription>
            Jogo #{{ game?.id }} • Bisca de {{ game?.difficulty || '3' }}
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-4">
          <p class="text-slate-600">Aguarda que alguém entre pelo Lobby.</p>
          <Button variant="outline" @click="router.push('/lobby')">Voltar ao Lobby</Button>
        </CardContent>
      </Card>
    </div>

    <div v-else-if="gameStatus === 'playing'" class="flex-1 flex flex-col">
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

        <div class="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2">
          <div
            class="flex items-center gap-3 px-4 py-1.5 rounded-full border shadow-sm transition-all duration-300"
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
        </div>

        <div class="flex items-center gap-6 bg-slate-50 px-4 py-1 rounded-lg border">
          <div class="text-center opacity-70">
            <span class="block text-[10px] uppercase font-bold text-slate-400">Oponente</span>
            <span class="text-xl font-mono font-black text-slate-600">{{ opponentScore }}</span>
          </div>
          <span class="text-slate-300 font-bold text-xs">VS</span>
          <div class="text-center">
            <span class="block text-[10px] uppercase font-bold text-green-600/70">Tu</span>
            <span class="text-xl font-mono font-black text-green-600">{{ myScore }}</span>
          </div>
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
            class="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/felt.png')] z-[-1] pointer-events-none"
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
                    class="w-16 h-24 md:w-20 md:h-28 rounded-lg shadow-lg border-2 border-white bg-blue-900 relative transition-transform duration-500"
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
                          {{ opponentName }}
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
                  <div class="absolute inset-0 flex items-center justify-center">
                    <span
                      class="bg-slate-900 text-white text-lg font-bold w-8 h-8 rounded-full flex items-center justify-center shadow-lg border border-white/20"
                    >
                      {{ safeGame.deck.length }}
                    </span>
                  </div>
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

    <div v-else class="text-center p-10">
      <h1 class="text-xl font-bold text-red-500">Erro: Jogo não encontrado</h1>
      <Button class="mt-4" @click="router.push('/lobby')">Voltar</Button>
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
          class="absolute inset-0 pointer-events-none opacity-30 bg-[url('https://www.transparenttextures.com/patterns/confetti.png')]"
        ></div>

        <CardHeader>
          <div class="text-7xl mb-4 animate-bounce filter drop-shadow-lg">
            {{ isWinner ? '🏆' : '💀' }}
          </div>
          <CardTitle
            class="text-4xl font-black uppercase tracking-widest"
            :class="isWinner ? 'text-yellow-600' : 'text-slate-600'"
          >
            {{ winnerMessage }}
          </CardTitle>
          <CardDescription class="text-lg mt-4 bg-white/50 p-4 rounded-xl border">
            <div class="grid grid-cols-2 divide-x divide-slate-300">
              <div class="flex flex-col">
                <span class="text-xs uppercase font-bold text-slate-500">Tu</span>
                <span
                  class="text-2xl font-black"
                  :class="isWinner ? 'text-green-600' : 'text-slate-800'"
                  >{{ myScore }}</span
                >
              </div>
              <div class="flex flex-col">
                <span class="text-xs uppercase font-bold text-slate-500">{{ opponentName }}</span>
                <span class="text-2xl font-black text-slate-800">{{ opponentScore }}</span>
              </div>
            </div>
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
            @click="router.push('/lobby')"
          >
            Voltar ao Lobby
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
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

// --- COMPUTEDS ---
const game = computed(() => gameStore.activeMultiplayerGame)

// Normalizar Status (Evita erro Playing vs playing)
const gameStatus = computed(() => game.value?.status?.toLowerCase())

const myID = computed(() => authStore.user?.id)
const amIPlayer1 = computed(() => game.value?.player1_user_id === myID.value)

// Nomes e Pontos
const opponentName = computed(() => {
  if (!game.value) return 'Oponente'
  if (amIPlayer1.value) {
    return game.value.player2?.nickname || 'A aguardar...'
  } else {
    return game.value.player1?.nickname || 'Criador da Sala'
  }
})

const myScore = computed(() =>
  amIPlayer1.value ? game.value.player1_points || 0 : game.value.player2_points || 0,
)
const opponentScore = computed(() =>
  amIPlayer1.value ? game.value.player2_points || 0 : game.value.player1_points || 0,
)

// --- MOCK DATA / SAFE GAME ---
const safeGame = computed(() => {
  const g = game.value || {}
  return {
    trumpSuit: g.trumpSuit || 'Copas',
    trumpCard: g.trumpCard || { rank: 'A', suit: 'Copas' },
    deck: g.deck || new Array(30).fill(null),
    table: g.table || [],
  }
})

// Mãos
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

// Mesa
const myPlayedCard = computed(() => safeGame.value.table.find((c) => c.playedBy === myID.value))
const opponentPlayedCard = computed(() =>
  safeGame.value.table.find((c) => c.playedBy !== myID.value),
)

// Lógica de Turno
const isMyTurn = computed(() => game.value?.currentTurn === myID.value)

// --- AÇÕES ---
const playCard = (card) => {
  if (!isMyTurn.value) return
  if (game.value?.id) {
    socketStore.playCard(game.value.id, card)
  }
}

// --- HELPERS VISUAIS ---
const getSuitIcon = (suit) => {
  const icons = { Copas: '♥', Ouros: '♦', Espadas: '♠', Paus: '♣' }
  return icons[suit] || '?'
}

const isRedSuit = (suit) => {
  return suit === 'Copas' || suit === 'Ouros'
}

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

// Buscar detalhes à API ao entrar (Nomes, etc)
const fetchGameDetails = async () => {
  if (!game.value?.id) return
  try {
    const response = await apiStore.get(`games/${game.value.id}`)
    gameStore.activeMultiplayerGame = { ...gameStore.activeMultiplayerGame, ...response.data.data }
  } catch (e) {
    console.error('Erro ao carregar detalhes do jogo:', e)
  }
}

// ... (imports mantêm-se)

onMounted(() => {
  if (!gameStore.activeMultiplayerGame) {
    router.push('/lobby')
    return
  }
  fetchGameDetails()

  // ESCUTAR O FIM DO JOGO
  socketStore.socket.on('game-ended', async (result) => {
    // 1. Mostrar o Modal Visualmente
    showGameOverModal.value = true

    // 2. Definir mensagens
    if (result.winnerId === 'Draw') {
      winnerMessage.value = 'Empate! 🤝'
      isWinner.value = false
    } else if (Number(result.winnerId) === Number(myID.value)) {
      winnerMessage.value = 'VITÓRIA! 🏆'
      isWinner.value = true

      // 🔥 3. SÓ O VENCEDOR ENVIA OS DADOS PARA A API 🔥
      await finalizeGameInAPI(result)
    } else {
      winnerMessage.value = 'Derrota... 😢'
      isWinner.value = false
    }
  })
})

// --- FUNÇÃO NOVA: Gravar na BD ---
const finalizeGameInAPI = async (result) => {
  if (!game.value?.id) return

  console.log('🏆 Sou o vencedor! A gravar resultado na BD...')

  try {
    const payload = {
      status: 'Ended',
      winner_user_id: result.winnerId,
      player1_points: result.p1Points,
      player2_points: result.p2Points,
      // Opcional: Calcular perdedor
      loser_user_id:
        Number(result.winnerId) === Number(game.value.player1_user_id)
          ? game.value.player2_user_id
          : game.value.player1_user_id,
    }

    await apiStore.put(`games/${game.value.id}`, payload)
    console.log('✅ Jogo guardado no histórico com sucesso!')

    // Atualizar saldo do user (opcional, se a API não devolver logo o user atualizado)
    authStore.refreshUser()
  } catch (error) {
    console.error('❌ Erro ao gravar fim de jogo na API:', error)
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
