<template>
  <div class="container mx-auto p-6 max-w-5xl min-h-[80vh] flex flex-col">
    <div class="mb-8 text-center space-y-2 relative">
      <h1
        class="text-4xl font-extrabold tracking-tight lg:text-5xl flex items-center justify-center gap-3"
      >
        <span class="text-6xl">🌍</span> Lobby Online
      </h1>

      <div class="flex items-center justify-center gap-2 text-sm">
        <p class="text-muted-foreground">Cria uma sala ou junta-te a uma partida.</p>
        <span
          class="flex h-2 w-2 rounded-full"
          :class="
            socketStore.joined ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-red-500'
          "
        ></span>
      </div>
    </div>

    <div class="grid lg:grid-cols-3 gap-8 flex-1">
      <Card
        class="lg:col-span-1 h-fit shadow-lg border-2 border-indigo-50 relative overflow-hidden"
      >
        <div
          v-if="gameStore.activeMultiplayerGame"
          class="bg-orange-50/50 p-6 flex flex-col h-full animate-in fade-in"
        >
          <CardHeader class="p-0 mb-4">
            <CardTitle class="text-orange-700 flex items-center gap-2">
              <span>⏳</span> A aguardar...
            </CardTitle>
            <CardDescription>
              Sala #{{ gameStore.activeMultiplayerGame.id }} criada.<br />
              À espera que alguém entre.
            </CardDescription>
          </CardHeader>

          <CardContent class="p-0 grid gap-3">
            <div class="flex justify-center my-4">
              <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-600"></div>
            </div>

            <Button
              variant="outline"
              class="w-full border-red-200 text-red-600 hover:bg-red-50"
              @click="cancelMyGame"
            >
              Cancelar Sala 🗑️
            </Button>
          </CardContent>
        </div>

        <div v-else>
          <CardHeader class="pb-4">
            <CardTitle class="flex items-center gap-2"> <span>✨</span> Criar Nova Sala </CardTitle>
            <CardDescription>Escolhe a variante da Bisca</CardDescription>
          </CardHeader>

          <CardContent class="grid gap-4 pt-6">
            <Button
              variant="outline"
              class="h-20 justify-start px-4 border-2 hover:border-indigo-500 hover:bg-indigo-50 transition-all group relative"
              @click="createNewGame('3')"
              :disabled="isLoading"
            >
              <div
                class="bg-white p-2 rounded-full shadow-sm mr-4 group-hover:scale-110 transition-transform"
              >
                <span class="text-2xl">🃏</span>
              </div>
              <div class="text-left">
                <div class="font-bold text-lg group-hover:text-indigo-700">Bisca de 3</div>
                <div class="text-xs text-muted-foreground">Rápido • 3 Cartas</div>
              </div>
              <span v-if="isLoading && loadingType === '3'" class="absolute right-4 animate-spin"
                >⏳</span
              >
            </Button>

            <Button
              variant="outline"
              class="h-20 justify-start px-4 border-2 hover:border-indigo-500 hover:bg-indigo-50 transition-all group relative"
              @click="createNewGame('9')"
              :disabled="isLoading"
            >
              <div
                class="bg-white p-2 rounded-full shadow-sm mr-4 group-hover:scale-110 transition-transform"
              >
                <span class="text-2xl">🎴</span>
              </div>
              <div class="text-left">
                <div class="font-bold text-lg group-hover:text-indigo-700">Bisca de 9</div>
                <div class="text-xs text-muted-foreground">Clássico • 9 Cartas</div>
              </div>
              <span v-if="isLoading && loadingType === '9'" class="absolute right-4 animate-spin"
                >⏳</span
              >
            </Button>
          </CardContent>
        </div>
      </Card>

      <Card class="lg:col-span-2 shadow-lg flex flex-col min-h-[500px]">
        <CardHeader class="border-b pb-4 space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <CardTitle class="flex items-center gap-2">
                <span>📋</span> Salas Disponíveis
              </CardTitle>
              <span
                class="text-xs font-bold bg-slate-100 px-3 py-1 rounded-full text-slate-600 border"
              >
                {{ filteredGames.length }} Online
              </span>
            </div>

            <Button
              variant="ghost"
              size="sm"
              class="text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
              @click="refreshList"
              :disabled="isRefreshing"
            >
              <span class="mr-2" :class="{ 'animate-spin': isRefreshing }">🔄</span>
              Atualizar
            </Button>
          </div>

          <div class="flex gap-2">
            <button
              v-for="filter in ['Todos', '3', '9']"
              :key="filter"
              @click="activeFilter = filter"
              class="px-3 py-1 rounded-full text-xs font-medium transition-colors border"
              :class="
                activeFilter === filter
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              "
            >
              {{ filter === 'Todos' ? 'Todos' : `Bisca de ${filter}` }}
            </button>
          </div>
        </CardHeader>

        <CardContent class="flex-1 bg-slate-50/50 p-6 overflow-y-auto max-h-[500px]">
          <div
            v-if="filteredGames.length === 0"
            class="flex flex-col items-center justify-center h-48 text-slate-400 gap-2"
          >
            <div
              class="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-3xl mb-2"
            >
              😴
            </div>
            <p class="font-medium">
              {{
                activeFilter === 'Todos'
                  ? 'Nenhuma sala encontrada.'
                  : `Sem jogos de Bisca de ${activeFilter}.`
              }}
            </p>
            <p class="text-sm">Sê o primeiro a criar uma!</p>
          </div>

          <div v-else class="grid gap-3">
            <TransitionGroup name="list">
              <div
                v-for="game in filteredGames"
                :key="game.id"
                class="group flex items-center justify-between p-4 bg-white border rounded-xl shadow-sm hover:shadow-md hover:border-indigo-200 transition-all"
              >
                <div class="flex items-center gap-4">
                  <div
                    class="w-12 h-12 flex items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 font-bold text-xl border border-indigo-100"
                  >
                    {{ game.type }}
                  </div>
                  <div>
                    <h3 class="font-bold text-slate-800 flex items-center gap-2">
                      Bisca de {{ game.type }}
                      <span
                        class="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full border"
                        >#{{ game.id }}</span
                      >
                    </h3>
                    <p class="text-sm text-slate-500 flex items-center gap-1">
                      <span class="w-2 h-2 rounded-full bg-green-500"></span>
                      Criado por:
                      <span class="font-medium text-slate-700">{{
                        game.player1?.nickname || game.player1?.name || 'Jogador'
                      }}</span>
                    </p>
                  </div>
                </div>

                <Button
                  @click="joinGame(game.id)"
                  class="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm font-semibold transition-transform active:scale-95"
                >
                  Entrar 🚀
                </Button>
              </div>
            </TransitionGroup>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSocketStore } from '@/stores/socket'
import { useGameStore } from '@/stores/game'
import { useAuthStore } from '@/stores/auth'
import { useAPIStore } from '@/stores/api'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'

const router = useRouter()
const socketStore = useSocketStore()
const gameStore = useGameStore()
const authStore = useAuthStore()
const apiStore = useAPIStore()

const myUserId = computed(() => authStore.user?.id)

// Loading States
const isLoading = ref(false)
const loadingType = ref(null)
const isRefreshing = ref(false)
const activeFilter = ref('Todos')

// --- COMPUTED PROPERTIES ---

const filteredGames = computed(() => {
  // 1. PROTEÇÃO: Se a lista ainda não existir, devolve vazio e não faz nada
  if (!gameStore.multiplayerGames || !Array.isArray(gameStore.multiplayerGames)) {
    return []
  }

  // 2. O código normal continua aqui...
  let games = gameStore.multiplayerGames.filter(
    (g) => (g.status === 'PE' || g.status === 'Pending') && g.player1_user_id !== myUserId.value,
  )

  if (activeFilter.value !== 'Todos') {
    games = games.filter((g) => g.type == activeFilter.value)
  }
  return games
})

// --- AÇÕES ---

// 1. Fetch Inicial (API) - Fundamental para ver jogos que já existem
const fetchLobbyGames = async () => {
  try {
    const response = await apiStore.get('games/lobby')

    // DEBUG: Vê o que a API trouxe
    console.log('Dados do Lobby:', response.data)

    // Se usas Laravel Resources, os dados vêm em response.data.data
    // Se usas return response()->json($games), vêm em response.data
    // O código abaixo tenta adivinhar:
    gameStore.multiplayerGames = response.data.data || response.data || []
  } catch (error) {
    console.error('Erro ao buscar jogos do lobby:', error)
    gameStore.multiplayerGames = [] // Em caso de erro, garante que é array vazio
  }
}

// 2. Criar Jogo (API -> Socket)
const createNewGame = async (difficulty) => {
  if (gameStore.activeMultiplayerGame) return // Já tenho jogo

  isLoading.value = true
  loadingType.value = difficulty

  try {
    // A: Criar na BD
    const response = await apiStore.post('games', { type: difficulty })

    // CORREÇÃO AQUI:
    // Baseado no teu log, o ID está diretamente dentro de 'data'.
    // Tentamos response.data.data (padrão Axios+Laravel) OU response.data (se o interceptor já limpou)
    const gameData = response.data.data || response.data

    // Verificação de segurança: O jogo tem ID?
    if (!gameData || !gameData.id) {
      throw new Error('Resposta da API sem ID de jogo')
    }

    // B: Enviar para Socket (para avisar os outros)
    socketStore.createGame(gameData)

    // C: Definir estado local "Waiting"
    gameStore.activeMultiplayerGame = gameData

    console.log('Sala criada com sucesso:', gameData)
  } catch (error) {
    console.error('Erro ao criar sala:', error)
    // Mostra o objeto completo para ajudar a diagnosticar se falhar
    if (error.response) console.error('Detalhe do erro:', error.response)

    alert('Erro ao criar sala. Tenta novamente.')
  } finally {
    isLoading.value = false
    loadingType.value = null
  }
}

// 3. Entrar num Jogo
const joinGame = async (gameId) => {
  if (isLoading.value) return
  isLoading.value = true

  try {
    // 1. Atualizar API (Laravel)
    // Nota: Confirma se o status deve ser 'Playing' ou 'PL' dependendo do teu Controller
    const updateData = { status: 'Playing', player2_user_id: myUserId.value }
    await apiStore.put(`games/${gameId}`, updateData)
    console.log('✅ API Atualizada')

    // 2. Juntar à sala no Socket
    socketStore.joinGame(gameId)

    // 3. 🔥 ARRANCAR O MOTOR DE JOGO
    const game = gameStore.multiplayerGames.find((g) => g.id === gameId)

    // CORREÇÃO CRUCIAL AQUI:
    // Tenta buscar no objeto 'player1' (Resource) ou na raiz (Model raw)
    const p1Id = game?.player1?.id || game?.player1_user_id

    if (p1Id) {
      console.log(`🚀 A enviar Start Engine: G:${gameId} P1:${p1Id} P2:${myUserId.value}`)
      socketStore.startGameEngine(gameId, p1Id, myUserId.value)
    } else {
      console.error('❌ Erro: Não consegui encontrar o ID do Player 1 neste jogo!', game)
      alert('Erro interno: ID do criador da sala não encontrado.')
    }
  } catch (error) {
    console.error('Erro ao entrar:', error)
    refreshList()
  } finally {
    isLoading.value = false
  }
}

// 4. Atualizar Lista
const refreshList = async () => {
  isRefreshing.value = true
  // Pede ao socket E à API para garantir sincronismo
  socketStore.emitJoin()
  await fetchLobbyGames()
  isRefreshing.value = false
}

// 5. Cancelar Jogo
const cancelMyGame = () => {
  if (gameStore.activeMultiplayerGame) {
    // Avisa socket para remover da lista
    socketStore.cancelGame(gameStore.activeMultiplayerGame.id)
    // Limpa estado local
    gameStore.activeMultiplayerGame = null
  }
}

onMounted(() => {
  socketStore.emitJoin() // Conecta aos rooms do socket
  fetchLobbyGames() // Busca a lista inicial na BD
})
</script>

<style scoped>
.list-enter-active,
.list-leave-active {
  transition: all 0.4s ease;
}
.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}
</style>
