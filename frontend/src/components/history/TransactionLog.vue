<template>
  <div class="flex flex-col min-h-[80vh] bg-slate-50 p-4 md:p-8">
    <Card class="w-full max-w-5xl mx-auto shadow-lg border-t-4 border-t-yellow-500 bg-white">

      <CardHeader>
        <div class="flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <CardTitle class="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <span>📒</span> Histórico de Movimentos
            </CardTitle>
            <CardDescription>Consulta o extrato de todas as tuas moedas.</CardDescription>
          </div>

          <div class="bg-yellow-50 px-5 py-3 rounded-xl border border-yellow-200 shadow-sm flex flex-col items-center md:items-end">
            <span class="text-xs font-bold text-yellow-700 uppercase tracking-wider">Saldo Atual</span>
            <div class="flex items-center gap-2">
              <span class="text-3xl font-black text-yellow-600 font-mono">{{ authStore.user?.coins_balance ?? 0 }}</span>
              <span class="text-2xl">💰</span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent class="p-0">

        <div v-if="isLoading" class="py-12 text-center text-slate-500">
           <div class="animate-spin h-8 w-8 border-4 border-yellow-200 border-t-yellow-600 rounded-full mx-auto mb-4"></div>
           <span class="font-medium animate-pulse">A atualizar extrato...</span>
        </div>

        <div v-else-if="transactions.length === 0" class="py-16 text-center text-slate-400">
           <span class="text-5xl block mb-4">🪙</span>
           <p>Ainda não tens movimentos na tua conta.</p>
        </div>

        <div v-else>
          <div class="overflow-x-auto">
            <table class="w-full text-sm text-left text-slate-500">
              <thead class="text-xs text-slate-500 uppercase bg-slate-50 border-b font-bold">
                <tr>
                  <th scope="col" class="px-6 py-4 w-1/4">Data</th>
                  <th scope="col" class="px-6 py-4 w-1/2">Descrição</th>
                  <th scope="col" class="px-6 py-4 text-right w-1/4">Valor</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr
                  v-for="t in transactions"
                  :key="t.id"
                  class="bg-white hover:bg-slate-50 transition-colors"
                >
                  <td class="px-6 py-4 whitespace-nowrap">
                    <div class="font-medium text-slate-900">
                      {{ new Date(t.transaction_datetime).toLocaleDateString('pt-PT') }}
                    </div>
                    <div class="text-xs text-slate-400">
                      {{ new Date(t.transaction_datetime).toLocaleTimeString('pt-PT', { hour: '2-digit', minute:'2-digit' }) }}
                    </div>
                  </td>

                  <td class="px-6 py-4">
                    <span
                      class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border"
                      :class="getTypeStyle(t.type)"
                    >
                      {{ formatTypeName(t.type) }}
                    </span>

                    <span v-if="t.game_id" class="ml-2 text-xs text-slate-400">
                      Jogo #{{ t.game_id }}
                    </span>
                    <span v-if="t.match_id" class="ml-2 text-xs text-slate-400">
                      Partida #{{ t.match_id }}
                    </span>
                  </td>

                  <td class="px-6 py-4 text-right">
                    <span
                      class="font-mono font-bold text-lg"
                      :class="t.coins > 0 ? 'text-green-600' : 'text-red-600'"
                    >
                      {{ t.coins > 0 ? '+' : '' }}{{ t.coins }} 💰
                    </span>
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

      <CardFooter class="pt-6 border-t bg-slate-50 rounded-b-lg">
        <Button variant="outline" @click="$router.push('/profile')" class="flex gap-2 text-slate-600">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          Voltar ao Perfil
        </Button>
      </CardFooter>
    </Card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAPIStore } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Pagination from '@/components/common/Pagination.vue'

const apiStore = useAPIStore()
const authStore = useAuthStore()

const transactions = ref([])
const isLoading = ref(true)
const pagination = ref({ current_page: 1, last_page: 1, total: 0, from: 0, to: 0 })

// Buscar dados à API (A rota já filtra pelo user logado)
const fetchTransactions = async (page = 1) => {
  isLoading.value = true
  try {
    // Endpoint: GET /api/transactions?page=1
    // Ajustar a resposta conforme o teu backend (assumindo Laravel Paginated Resource)
    const response = await apiStore.get(`transactions?page=${page}`)
    const data = response.data

    transactions.value = data.data || []

    // Atualizar Paginação
    pagination.value = {
      current_page: data.current_page || 1,
      last_page: data.last_page || 1,
      total: data.total || 0,
      from: data.from || 0,
      to: data.to || 0
    }
  } catch (error) {
    console.error('Erro ao buscar histórico:', error)
  } finally {
    isLoading.value = false
  }
}

const changePage = (page) => {
  fetchTransactions(page)
}

// Formatação amigável dos nomes técnicos da BD
// Baseado na tabela coin_transaction_types (G2)
const formatTypeName = (typeObj) => {
  // O tipo pode vir como objeto (t.type.name) ou string simples, dependendo da API
  const typeName = typeof typeObj === 'object' ? typeObj?.name : typeObj;

  if (!typeName) return 'Movimento'

  const map = {
    'bonus': '🎁 Bónus de Boas-vindas',
    'Bonus': '🎁 Bónus de Boas-vindas',

    'purchase': '🛒 Compra de Moedas',
    'Coin purchase': '🛒 Compra de Moedas',

    'game_entry': '🎫 Entrada em Jogo',
    'Game fee': '🎫 Taxa de Jogo',

    'game_win': '🏆 Prémio de Vitória',
    'Game payout': '🏆 Prémio de Vitória',

    'game_draw': '🤝 Reembolso (Empate)',

    'match_entry': '⚔️ Aposta de Partida',
    'Match stake': '⚔️ Aposta de Partida',

    'match_win': '👑 Prémio de Partida',
    'Match payout': '👑 Prémio de Partida'
  }
  return map[typeName] || typeName
}

// Estilos visuais (Badges)
const getTypeStyle = (typeObj) => {
  const typeName = typeof typeObj === 'object' ? typeObj?.name : typeObj;

  if (!typeName) return 'bg-gray-100 text-gray-700'

  // Normalizar para lowercase para comparação
  const t = typeName.toLowerCase()

  if (t.includes('bonus')) return 'bg-purple-100 text-purple-700 border-purple-200'
  if (t.includes('purchase')) return 'bg-blue-100 text-blue-700 border-blue-200'
  if (t.includes('win') || t.includes('payout')) return 'bg-green-100 text-green-700 border-green-200'
  if (t.includes('entry') || t.includes('fee') || t.includes('stake')) return 'bg-orange-100 text-orange-700 border-orange-200'
  if (t.includes('draw') || t.includes('refund')) return 'bg-slate-100 text-slate-700 border-slate-200'

  return 'bg-gray-100 text-gray-700 border-gray-200'
}

onMounted(() => {
  fetchTransactions()
})
</script>
