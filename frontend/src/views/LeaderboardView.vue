<template>
  <div class="container mx-auto p-4 md:p-6 max-w-4xl min-h-[80vh] flex flex-col">

    <div class="text-center mb-10 space-y-2 animate-in fade-in slide-in-from-top-4 duration-500">
      <h1 class="text-4xl font-extrabold text-slate-900 flex items-center justify-center gap-3">
        <span class="text-5xl filter drop-shadow-md">🏆</span> Hall of Fame
      </h1>
      <p class="text-slate-500 text-lg">Os mestres da Bisca ordenados pela sua glória.</p>
    </div>

    <Card class="shadow-xl border-t-4 border-t-indigo-600 bg-white flex-1 flex flex-col">

      <CardHeader class="border-b border-slate-100">
        <div class="flex flex-col md:flex-row items-center justify-between gap-4">

          <div>
            <CardTitle class="text-2xl font-bold text-slate-800">Classificação Global</CardTitle>
            <CardDescription>Top Jogadores</CardDescription>
          </div>

          <div class="flex p-1 bg-slate-100 rounded-lg shadow-inner">
            <button
              v-for="tab in tabs"
              :key="tab.key"
              @click="currentTab = tab.key"
              class="px-4 py-2 text-sm font-bold rounded-md transition-all duration-200"
              :class="currentTab === tab.key
                ? 'bg-white text-indigo-600 shadow-sm scale-105'
                : 'text-slate-500 hover:text-slate-700'"
            >
              {{ tab.label }}
            </button>
          </div>

        </div>
      </CardHeader>

      <CardContent class="p-0 flex-1">

        <LeaderboardTable
          :items="leaderboardData"
          :is-loading="isLoading"
          :label="activeTabConfig.columnLabel"
          :value-key="activeTabConfig.valueKey"
          :type="activeTabConfig.format"
        />

      </CardContent>
    </Card>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useAPIStore } from '@/services/api'
import LeaderboardTable from '@/components/stats/LeaderboardTable.vue'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'



const apiStore = useAPIStore()

// --- ESTADO ---
const isLoading = ref(true)
const leaderboardData = ref([])
const currentTab = ref('wins') // Default tab

// --- CONFIGURAÇÃO DAS TABS ---
const tabs = [
  {
    key: 'wins',
    label: 'Vitórias',
    columnLabel: 'Vitórias',
    valueKey: 'total_wins', // Campo que vem da API
    format: 'number'
  },
  {
    key: 'coins',
    label: 'Mais Ricos',
    columnLabel: 'Fortuna',
    valueKey: 'total_coins', // Campo que vem da API (ou coins_balance)
    format: 'coins'
  }
]

// Computed para aceder facilmente à config da tab ativa
const activeTabConfig = computed(() => {
  return tabs.find(t => t.key === currentTab.value) || tabs[0]
})

// --- API ---
const fetchLeaderboard = async () => {
  isLoading.value = true
  leaderboardData.value = []

  try {
    // Endpoint: GET /api/leaderboard?type=wins OU ?type=coins
    const response = await apiStore.get(`leaderboard?type=${currentTab.value}`)

    // Assumimos que a API devolve { data: [...] }
    leaderboardData.value = response.data.data || response.data

  } catch (error) {
    console.error("Erro ao carregar leaderboard:", error)
  } finally {
    isLoading.value = false
  }
}

// Recarregar quando a tab muda
watch(currentTab, () => {
  fetchLeaderboard()
})

onMounted(() => {
  fetchLeaderboard()
})
</script>
