<template>
  <div class="container mx-auto p-4 md:p-6 max-w-6xl min-h-[80vh] flex flex-col font-sans">

    <div class="mb-8 text-center space-y-2 relative animate-in fade-in duration-700">
      <h1 class="text-4xl font-extrabold tracking-tight lg:text-5xl flex items-center justify-center gap-3 text-slate-900">
        <span class="text-5xl md:text-6xl">🌍</span> Lobby Online
      </h1>

      <div class="flex items-center justify-center gap-3 text-sm font-medium">
        <p class="text-slate-500">Cria uma sala ou junta-te a uma partida.</p>
        <span class="text-slate-300">|</span>
        <div class="flex items-center gap-2">
          <span
            class="flex h-2.5 w-2.5 rounded-full transition-all duration-500"
            :class="isConnected ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-red-500 animate-pulse'"
          ></span>
          <span class="text-xs font-bold uppercase tracking-wide" :class="isConnected ? 'text-green-600' : 'text-red-500'">
            {{ isConnected ? 'Conectado' : 'A conectar...' }}
          </span>
        </div>
      </div>
    </div>

    <div class="grid lg:grid-cols-3 gap-6 md:gap-8 flex-1">

      <div class="lg:col-span-1 space-y-6">

        <div
          v-if="myActiveGame"
          class="bg-orange-50 border-2 border-orange-200 rounded-2xl p-6 shadow-xl animate-in zoom-in-95 duration-300 relative overflow-hidden"
        >
          <div class="absolute -right-10 -top-10 w-40 h-40 bg-orange-200 rounded-full blur-3xl opacity-50 pointer-events-none"></div>

          <div class="text-center mb-6 relative z-10">
            <div class="text-5xl mb-3 animate-bounce">⏳</div>
            <h3 class="text-xl font-bold text-orange-900">A aguardar oponente...</h3>
            <p class="text-sm text-orange-700/80 font-medium mt-1">
              Sala #{{ myActiveGame.id }} • Bisca de {{ myActiveGame.type }}
            </p>
          </div>

          <div class="flex justify-center my-8 relative z-10">
            <div class="relative">
               <div class="animate-spin rounded-full h-16 w-16 border-4 border-orange-200 border-t-orange-600"></div>
               <div class="absolute inset-0 flex items-center justify-center font-bold text-orange-600 text-xs">VS</div>
            </div>
          </div>

          <div class="space-y-3 relative z-10">
            <button
              v-if="myActiveGame.status === 'PL' || myActiveGame.status === 'Playing'"
              @click="enterGame"
              class="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition-all shadow-md transform hover:scale-[1.02]"
            >
              O Jogo Começou! Entrar ➡️
            </button>
            <button
              v-else
              @click="cancelMyGame"
              class="w-full py-3 bg-white border border-red-200 text-red-600 hover:bg-red-50 font-bold rounded-xl transition-colors shadow-sm"
            >
              Cancelar Sala 🗑️
            </button>
          </div>
        </div>

        <div v-else class="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden h-fit">
          <div class="p-5 border-b border-slate-100 bg-slate-50/50">
            <h3 class="font-bold text-lg flex items-center gap-2 text-slate-800">
              <span>✨</span> Criar Nova Sala
            </h3>
            <p class="text-xs text-slate-500 font-medium mt-0.5">Escolhe o modo de jogo</p>
          </div>

          <div class="p-5 space-y-4">
            <button
              class="w-full flex items-center p-4 border-2 border-slate-100 rounded-xl hover:border-indigo-500 hover:bg-indigo-50/50 transition-all group relative text-left"
              @click="createNewGame('3')"
            >
              <div class="bg-indigo-100/50 p-3 rounded-full shadow-sm mr-4 group-hover:scale-110 transition-transform text-2xl">
                🃏
              </div>
              <div>
                <div class="font-bold text-lg text-slate-800 group-hover:text-indigo-700 transition-colors">Bisca de 3</div>
                <div class="text-xs text-slate-400 font-medium">Rápido • 3 Cartas</div>
              </div>
            </button>

            <button
              class="w-full flex items-center p-4 border-2 border-slate-100 rounded-xl hover:border-indigo-500 hover:bg-indigo-50/50 transition-all group relative text-left"
              @click="createNewGame('9')"
            >
              <div class="bg-purple-100/50 p-3 rounded-full shadow-sm mr-4 group-hover:scale-110 transition-transform text-2xl">
                🎴
              </div>
              <div>
                <div class="font-bold text-lg text-slate-800 group-hover:text-indigo-700 transition-colors">Bisca de 9</div>
                <div class="text-xs text-slate-400 font-medium">Clássico • 9 Cartas</div>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div class="lg:col-span-2 flex flex-col h-[600px] bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden">

        <div class="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-4 z-10 shadow-sm">
          <div class="flex items-center gap-3">
            <div class="bg-indigo-100 p-2 rounded-lg text-indigo-700">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>
            </div>
            <div>
              <h2 class="font-bold text-slate-800 text-sm md:text-base">Salas Disponíveis</h2>
              <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{{ filteredGames.length }} Encontradas</span>
            </div>
          </div>

          <div class="flex bg-slate-100 p-1 rounded-lg">
            <button
              v-for="filter in ['Todos', '3', '9']"
              :key="filter"
              @click="activeFilter = filter"
              class="px-4 py-1.5 text-xs font-bold rounded-md transition-all"
              :class="activeFilter === filter ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
            >
              {{ filter === 'Todos' ? 'Todas' : filter }}
            </button>
            <button
              @click="refreshList"
              class="px-3 py-1.5 ml-1 text-slate-400 hover:text-indigo-600 transition-colors"
              title="Atualizar"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="animate-spin-slow"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
            </button>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto p-4 bg-slate-50/50 scrollbar-thin scrollbar-thumb-slate-200">

          <div v-if="filteredGames.length === 0" class="h-full flex flex-col items-center justify-center text-slate-400 opacity-60">
            <div class="text-6xl mb-4 grayscale opacity-50">🏟️</div>
            <p class="font-medium text-lg">Nenhuma sala encontrada.</p>
            <p class="text-sm">Sê o primeiro a criar uma!</p>
          </div>

          <div v-else class="grid gap-3 content-start">
            <div
              v-for="game in filteredGames"
              :key="game.id"
              class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all flex items-center justify-between group relative overflow-hidden"
            >
              <div class="flex items-center gap-4 relative z-10">
                <div
                  class="w-12 h-12 rounded-xl flex items-center justify-center font-black text-xl border shadow-sm"
                  :class="game.type === '9' ? 'bg-purple-50 text-purple-600 border-purple-100' : 'bg-indigo-50 text-indigo-600 border-indigo-100'"
                >
                  {{ game.type }}
                </div>

                <div>
                  <h4 class="font-bold text-slate-800 flex items-center gap-2">
                    Bisca de {{ game.type }}
                    <span class="text-[10px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded border border-slate-200">#{{ game.id }}</span>
                  </h4>
                  <div class="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                    <div class="h-5 w-5 rounded-full bg-slate-200 overflow-hidden">
                       <img :src="getAvatarUrl(game.player1)" class="w-full h-full object-cover">
                    </div>
                    <span class="font-medium text-slate-700">{{ getCreatorName(game) }}</span>
                    <span class="text-slate-300 mx-1">•</span>
                    <span class="text-green-600 font-bold text-[10px] uppercase bg-green-50 px-1.5 rounded-sm">Aguardando</span>
                  </div>
                </div>
              </div>

              <button
                @click="joinGame(game.id)"
                class="relative z-10 px-5 py-2.5 bg-slate-900 hover:bg-indigo-600 text-white text-sm font-bold rounded-lg shadow-sm transform transition-all active:scale-95 opacity-0 group-hover:opacity-100 translate-x-4 group-hover:translate-x-0"
              >
                Juntar ⚔️
              </button>

              <div class="absolute inset-0 bg-slate-50 opacity-0 group-hover:opacity-100 transition-opacity z-0"></div>
            </div>
          </div>

        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import socketService from '@/services/socket'
import { useGameStore } from '@/stores/game'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const gameStore = useGameStore()
const authStore = useAuthStore()

const activeFilter = ref('Todos')
const isConnected = ref(false)

// --- COMPUTED ---

const myActiveGame = computed(() => gameStore.activeMultiplayerGame)
const myUserId = computed(() => authStore.user?.id)

// Filtragem da lista
const filteredGames = computed(() => {
  if (!gameStore.multiplayerGames) return []

  return gameStore.multiplayerGames
    .filter(g => {
       // Apenas jogos Pendentes
       const isPending = g.status === 'Pending' || g.status === 'PE'
       // Não mostrar o meu próprio jogo na lista (já aparece no card esquerdo)
       const isMine = String(g.player1_user_id) === String(myUserId.value) ||
                      String(g.player1?.id) === String(myUserId.value)
       return isPending && !isMine
    })
    .filter(g => activeFilter.value === 'Todos' || g.type == activeFilter.value)
})

// --- ACTIONS ---

const refreshList = () => {
  socketService.emitGetGames()
  isConnected.value = socketService.socket?.connected || false
}

const createNewGame = (type) => {
  socketService.createGame({ type, mode: 'multiplayer' })
}

const joinGame = (gameId) => {
  socketService.joinGame(gameId)
}

const cancelMyGame = () => {
  if (myActiveGame.value) {
    socketService.cancelGame(myActiveGame.value.id)
  }
}

const enterGame = () => {
  router.push('/game')
}

// --- HELPER ---
const getCreatorName = (game) => {
  return game.player1?.nickname || game.player1?.name || 'Jogador'
}

const getAvatarUrl = (user) => {
  if (user && user.photo_avatar_filename) {
    return `http://localhost:8000/storage/photos/${user.photo_avatar_filename}`
  }
  const name = user?.nickname || 'User'
  return `https://ui-avatars.com/api/?name=${name}&background=random`
}

// --- LIFECYCLE ---

onMounted(() => {
  socketService.init()

  setTimeout(() => {
    refreshList()
    isConnected.value = true
  }, 500)
})

// Auto-redirect quando o jogo começa
watch(
  () => myActiveGame.value,
  (newGame) => {
    if (newGame && (newGame.status === 'Playing' || newGame.status === 'PL')) {
      router.push('/game')
    }
  },
  { deep: true }
)
</script>
