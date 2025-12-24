<template>
  <div class="flex flex-col min-h-[80vh] bg-slate-50 p-4 md:p-8">
    <Card class="w-full max-w-6xl mx-auto shadow-xl border-t-4 border-t-blue-600 bg-white">

      <CardHeader class="pb-2 border-b border-slate-100">
        <div class="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <CardTitle class="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <span>📜</span> Histórico de Jogos
            </CardTitle>
            <CardDescription>
              Os teus últimos combates no tabuleiro multiplayer.
            </CardDescription>
          </div>

          <div class="flex gap-2">
             </div>
        </div>
      </CardHeader>

      <CardContent class="p-0">

        <div v-if="isLoading" class="py-16 text-center text-slate-500">
          <div class="animate-spin h-8 w-8 border-4 border-blue-200 border-t-blue-600 rounded-full mx-auto mb-4"></div>
          <span class="font-medium animate-pulse">A carregar o teu legado...</span>
        </div>

        <div v-else-if="games.length === 0" class="py-16 text-center text-slate-500">
          <span class="text-5xl block mb-4">📭</span>
          <p class="mb-4 text-lg">Ainda não realizaste nenhum jogo multiplayer.</p>
          <Button @click="$router.push('/')" class="bg-indigo-600 text-white hover:bg-indigo-700">
            Ir para o Lobby
          </Button>
        </div>

        <div v-else>
          <div class="overflow-x-auto">
            <table class="w-full text-sm text-left text-slate-500">
              <thead class="text-xs text-slate-500 uppercase bg-slate-50 border-b font-bold tracking-wider">
                <tr>
                  <th scope="col" class="px-6 py-4">Data</th>
                  <th scope="col" class="px-6 py-4">Modo</th>
                  <th scope="col" class="px-6 py-4">Adversário</th>
                  <th scope="col" class="px-6 py-4 text-center">Resultado</th>
                  <th scope="col" class="px-6 py-4 text-center">Pontuação</th>
                  <th scope="col" class="px-6 py-4 text-right">Detalhes</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="game in games" :key="game.id" class="hover:bg-slate-50/80 transition-colors group">

                  <td class="px-6 py-4 whitespace-nowrap">
                    <div class="font-bold text-slate-700">
                      {{ formatDate(game.ended_at) }}
                    </div>
                    <div class="text-xs text-slate-400">
                      {{ formatTime(game.ended_at) }} • {{ formatDuration(game.total_time) }}
                    </div>
                  </td>

                  <td class="px-6 py-4">
                    <span
                      class="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium border"
                      :class="game.type == '9' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-orange-50 text-orange-700 border-orange-200'"
                    >
                      Bisca de {{ game.type }}
                    </span>
                  </td>

                  <td class="px-6 py-4">
                    <div class="flex items-center gap-3">
                      <div class="h-8 w-8 rounded-full bg-slate-200 overflow-hidden border border-slate-300">
                         <img
                           :src="getAvatarUrl(getOpponent(game))"
                           class="h-full w-full object-cover"
                           @error="handleImageError"
                         >
                      </div>
                      <span class="font-bold text-slate-700">
                        {{ getOpponentName(game) }}
                      </span>
                    </div>
                  </td>

                  <td class="px-6 py-4 text-center">
                    <span v-if="game.winner_user_id === authStore.user?.id"
                      class="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-full border border-green-200 shadow-sm"
                    >
                      <span>🏆</span> VITÓRIA
                      <span v-if="getMyPoints(game) >= 91" class="ml-1 text-[10px] uppercase bg-green-600 text-white px-1 rounded">Capote</span>
                    </span>
                    <span v-else-if="game.is_draw"
                       class="inline-flex items-center gap-1 bg-slate-100 text-slate-600 text-xs font-bold px-3 py-1 rounded-full border border-slate-200"
                    >
                       EMPATE
                    </span>
                    <span v-else
                      class="inline-flex items-center gap-1 bg-red-100 text-red-800 text-xs font-bold px-3 py-1 rounded-full border border-red-200"
                    >
                      DERROTA
                    </span>
                  </td>

                  <td class="px-6 py-4 text-center">
                    <div class="inline-flex items-center bg-slate-100 rounded-lg px-3 py-1 border border-slate-200 font-mono text-base">
                      <span :class="game.winner_user_id === authStore.user?.id ? 'text-green-600 font-black' : 'text-slate-500'">
                        {{ getMyPoints(game) }}
                      </span>
                      <span class="text-slate-300 mx-2 text-xs">vs</span>
                      <span :class="game.winner_user_id !== authStore.user?.id ? 'text-red-600 font-black' : 'text-slate-500'">
                        {{ getOpponentPoints(game) }}
                      </span>
                    </div>
                  </td>

                  <td class="px-6 py-4 text-right">
                     <Button variant="ghost" size="sm" class="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-indigo-600">
                        Ver Mais
                     </Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="p-4 border-t border-slate-100 bg-slate-50/50">
            <Pagination
              v-if="pagination.last_page > 1"
              :current-page="pagination.current_page"
              :last-page="pagination.last_page"
              :total="pagination.total"
              :from="pagination.from"
              :to="pagination.to"
              @page-change="changePage"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAPIStore } from '@/services/api' // Usar store de API genérica
import { useAuthStore } from '@/stores/auth'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Pagination from '@/components/common/Pagination.vue'

const apiStore = useAPIStore()
const authStore = useAuthStore()

const games = ref([])
const isLoading = ref(true)
const pagination = ref({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 })

// --- FETCH DATA ---
const fetchHistory = async (page = 1) => {
  isLoading.value = true
  try {
    // Endpoint: GET /api/games?page=1
    // Assume-se que o backend filtra automaticamente pelo user logado (Auth::id())
    const response = await apiStore.get(`games/history?page=${page}`)
    const data = response.data

    games.value = data.data || []
    pagination.value = {
      current_page: data.current_page,
      last_page: data.last_page,
      total: data.total,
      from: data.from,
      to: data.to
    }
  } catch (error) {
    console.error("Erro ao carregar histórico", error)
  } finally {
    isLoading.value = false
  }
}

const changePage = (page) => {
  fetchHistory(page)
}

// --- HELPERS LÓGICA ---
const isMePlayer1 = (game) => game.player1_user_id === authStore.user?.id

const getOpponent = (game) => isMePlayer1(game) ? game.player2 : game.player1
const getOpponentName = (game) => getOpponent(game)?.nickname || 'Desconhecido'

const getMyPoints = (game) => isMePlayer1(game) ? game.player1_points : game.player2_points
const getOpponentPoints = (game) => isMePlayer1(game) ? game.player2_points : game.player1_points

// --- HELPERS FORMAT ---
const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' })
}

const formatTime = (dateStr) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
}

const formatDuration = (seconds) => {
  if (!seconds) return ''
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}m ${s}s`
}

// --- HELPERS IMAGEM ---
const getAvatarUrl = (user) => {
  if (user && user.photo_avatar_filename) {
    return `http://localhost:8000/storage/photos/${user.photo_avatar_filename}`
  }
  const name = user?.nickname || 'User'
  return `https://ui-avatars.com/api/?name=${name}&background=random`
}

const handleImageError = (e) => {
  e.target.src = `https://ui-avatars.com/api/?name=User&background=ccc`
}

onMounted(() => {
  fetchHistory()
})
</script>
