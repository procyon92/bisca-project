<template>
  <div class="container mx-auto p-6 max-w-7xl min-h-[80vh] flex flex-col font-sans">

    <div class="mb-8 flex flex-col md:flex-row items-center justify-between gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
      <div>
        <h1 class="text-3xl font-extrabold text-slate-900 flex items-center gap-3">
          <span class="bg-slate-900 text-white p-2 rounded-lg text-2xl">🛡️</span>
          Painel de Administração
        </h1>
        <p class="text-slate-500 mt-1">Gere utilizadores, consulta logs e controla o sistema.</p>
      </div>

      <div class="flex bg-white p-1 rounded-lg border shadow-sm">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          @click="activeTab = tab.key"
          class="px-4 py-2 text-sm font-bold rounded-md transition-all flex items-center gap-2"
          :class="activeTab === tab.key ? 'bg-slate-100 text-slate-900 shadow-inner' : 'text-slate-500 hover:text-slate-700'"
        >
          <span>{{ tab.icon }}</span> {{ tab.label }}
        </button>
      </div>
    </div>

    <div v-if="activeTab === 'overview'" class="space-y-6 animate-in fade-in duration-300">

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card class="border-t-4 border-t-indigo-500 shadow-md">
          <CardContent class="p-6 flex items-center gap-4">
            <div class="p-3 bg-indigo-50 text-indigo-600 rounded-full text-2xl">👥</div>
            <div>
              <p class="text-xs font-bold text-slate-400 uppercase">Utilizadores</p>
              <h3 class="text-2xl font-black text-slate-800">{{ stats.total_users }}</h3>
            </div>
          </CardContent>
        </Card>

        <Card class="border-t-4 border-t-green-500 shadow-md">
          <CardContent class="p-6 flex items-center gap-4">
            <div class="p-3 bg-green-50 text-green-600 rounded-full text-2xl">🎮</div>
            <div>
              <p class="text-xs font-bold text-slate-400 uppercase">Jogos Realizados</p>
              <h3 class="text-2xl font-black text-slate-800">{{ stats.total_games }}</h3>
            </div>
          </CardContent>
        </Card>

        <Card class="border-t-4 border-t-yellow-500 shadow-md">
          <CardContent class="p-6 flex items-center gap-4">
            <div class="p-3 bg-yellow-50 text-yellow-600 rounded-full text-2xl">💰</div>
            <div>
              <p class="text-xs font-bold text-slate-400 uppercase">Moedas em Circulação</p>
              <h3 class="text-2xl font-black text-slate-800">{{ stats.total_coins }}</h3>
            </div>
          </CardContent>
        </Card>

        <Card class="border-t-4 border-t-red-500 shadow-md">
          <CardContent class="p-6 flex items-center gap-4">
            <div class="p-3 bg-red-50 text-red-600 rounded-full text-2xl">⚔️</div>
            <div>
              <p class="text-xs font-bold text-slate-400 uppercase">Jogos Ativos</p>
              <h3 class="text-2xl font-black text-slate-800">{{ stats.active_games }}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      <div class="grid md:grid-cols-2 gap-6">
        <Card class="hover:shadow-lg transition-shadow cursor-pointer group" @click="$router.push('/admin/GameHistory')">
          <CardHeader>
            <CardTitle class="flex items-center gap-2 group-hover:text-indigo-600 transition-colors">
              📜 Histórico Global de Jogos
            </CardTitle>
            <CardDescription>Consulta todos os jogos realizados na plataforma.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" class="w-full">Aceder</Button>
          </CardContent>
        </Card>

        <Card class="hover:shadow-lg transition-shadow cursor-pointer group" @click="$router.push('/admin/WalletHistory')">
          <CardHeader>
            <CardTitle class="flex items-center gap-2 group-hover:text-indigo-600 transition-colors">
              🪙 Registo de Transações
            </CardTitle>
            <CardDescription>Consulta todos os movimentos financeiros (compras/prémios).</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" class="w-full">Aceder</Button>
          </CardContent>
        </Card>
      </div>
    </div>

    <Card v-else-if="activeTab === 'users'" class="flex-1 shadow-md animate-in fade-in slide-in-from-bottom-2 duration-300">
      <CardHeader class="border-b border-slate-100 pb-4">
        <div class="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <CardTitle>Gestão de Utilizadores</CardTitle>
            <CardDescription>Visualiza, bloqueia ou remove contas.</CardDescription>
          </div>

          <div class="relative w-full md:w-64">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
            <Input
              v-model="searchQuery"
              placeholder="Pesquisar nome ou email..."
              class="pl-10"
            />
          </div>
        </div>
      </CardHeader>

      <CardContent class="p-0">
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left text-slate-500">
            <thead class="text-xs text-slate-700 uppercase bg-slate-50 border-b">
              <tr>
                <th class="px-6 py-3">Utilizador</th>
                <th class="px-6 py-3">Email</th>
                <th class="px-6 py-3 text-center">Tipo</th>
                <th class="px-6 py-3 text-center">Status</th>
                <th class="px-6 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-if="isLoadingUsers" class="bg-white">
                <td colspan="5" class="px-6 py-8 text-center">
                  <div class="animate-spin h-6 w-6 border-2 border-indigo-600 rounded-full border-t-transparent mx-auto"></div>
                </td>
              </tr>

              <tr v-else-if="filteredUsers.length === 0" class="bg-white">
                <td colspan="5" class="px-6 py-8 text-center text-slate-400">
                  Nenhum utilizador encontrado.
                </td>
              </tr>

              <tr v-for="user in filteredUsers" :key="user.id" class="bg-white hover:bg-slate-50 transition-colors">

                <td class="px-6 py-3 flex items-center gap-3">
                  <div class="h-8 w-8 rounded-full bg-slate-200 overflow-hidden">
                    <img :src="getAvatarUrl(user)" class="h-full w-full object-cover">
                  </div>
                  <div>
                    <div class="font-bold text-slate-800">{{ user.name }}</div>
                    <div class="text-xs text-slate-400">@{{ user.nickname }}</div>
                  </div>
                </td>

                <td class="px-6 py-3 font-mono text-xs">{{ user.email }}</td>

                <td class="px-6 py-3 text-center">
                  <span v-if="user.type === 'A'" class="bg-purple-100 text-purple-700 text-xs font-bold px-2 py-1 rounded border border-purple-200">ADMIN</span>
                  <span v-else class="bg-slate-100 text-slate-600 text-xs font-bold px-2 py-1 rounded border border-slate-200">JOGADOR</span>
                </td>

                <td class="px-6 py-3 text-center">
                  <span v-if="user.blocked" class="bg-red-100 text-red-700 text-xs font-bold px-2 py-1 rounded border border-red-200 flex items-center justify-center gap-1 w-fit mx-auto">
                    🔒 Bloqueado
                  </span>
                  <span v-else class="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded border border-green-200 flex items-center justify-center gap-1 w-fit mx-auto">
                    ✅ Ativo
                  </span>
                </td>

                <td class="px-6 py-3 text-right">
                  <div class="flex items-center justify-end gap-2" v-if="user.id !== authStore.user.id">

                    <Button
                      size="sm"
                      variant="outline"
                      :class="user.blocked ? 'border-green-200 text-green-600 hover:bg-green-50' : 'border-slate-200 text-slate-500 hover:bg-slate-100'"
                      @click="toggleBlockUser(user)"
                      :title="user.blocked ? 'Desbloquear' : 'Bloquear'"
                    >
                      {{ user.blocked ? '🔓' : '🔒' }}
                    </Button>

                    <Button
                      size="sm"
                      variant="destructive"
                      class="h-8 w-8 p-0"
                      @click="confirmDeleteUser(user)"
                      title="Apagar Utilizador"
                    >
                      🗑️
                    </Button>
                  </div>
                  <div v-else class="text-xs text-slate-300 italic">
                    (Eu)
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAPIStore } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

// UI Components
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

const apiStore = useAPIStore()
const authStore = useAuthStore()
const toastStore = useToastStore()

// --- STATE ---
const activeTab = ref('overview')
const isLoadingUsers = ref(false)
const searchQuery = ref('')
const users = ref([])

// Estatísticas Placeholder (Idealmente viriam de um endpoint /statistics)
const stats = ref({
  total_users: 0,
  total_games: 0,
  active_games: 0,
  total_coins: 0
})

const tabs = [
  { key: 'overview', label: 'Dashboard', icon: '📊' },
  { key: 'users', label: 'Utilizadores', icon: '👥' }
]

// --- COMPUTED ---
const filteredUsers = computed(() => {
  if (!searchQuery.value) return users.value
  const q = searchQuery.value.toLowerCase()
  return users.value.filter(u =>
    u.name.toLowerCase().includes(q) ||
    u.email.toLowerCase().includes(q) ||
    (u.nickname && u.nickname.toLowerCase().includes(q))
  )
})

// --- HELPERS ---
const getAvatarUrl = (user) => {
  if (user.photo_avatar_filename) {
    return `http://localhost:8000/storage/photos/${user.photo_avatar_filename}`
  }
  const name = user.nickname || user.name || 'User'
  return `https://ui-avatars.com/api/?name=${name}&background=random`
}

// --- API ACTIONS ---

const fetchStatistics = async () => {
  try {
    // Endpoint: GET /api/statistics (ou calcular localmente se não existir)
    // Para este exemplo, vou simular ou buscar dados reais se tiveres o endpoint
    const response = await apiStore.get('statistics')
    stats.value = response.data
  } catch (e) {
    console.warn("Estatísticas não disponíveis:", e)
    // Fallback fictício para demo visual
    stats.value = { total_users: users.value.length, total_games: '-', active_games: '-', total_coins: '-' }
  }
}

const fetchUsers = async () => {
  isLoadingUsers.value = true
  try {
    const response = await apiStore.get('users')
    users.value = response.data.data || response.data
    // Update local stats count
    stats.value.total_users = users.value.length
  } catch (error) {
    console.error("Erro ao carregar utilizadores", error)
    toastStore.showError("Não foi possível carregar a lista de utilizadores.")
  } finally {
    isLoadingUsers.value = false
  }
}

const toggleBlockUser = async (user) => {
  const originalStatus = user.blocked
  const newStatus = !originalStatus

  // Optimistic Update
  user.blocked = newStatus

  try {
    // Endpoint: PATCH /users/{id} com { blocked: true/false }
    await apiStore.patch(`users/${user.id}`, { blocked: newStatus })

    toastStore.showSuccess(
      `Utilizador ${user.nickname} ${newStatus ? 'bloqueado' : 'desbloqueado'}.`
    )
  } catch (error) {
    // Revert
    user.blocked = originalStatus
    toastStore.showError("Erro ao atualizar estado do utilizador.")
  }
}

const confirmDeleteUser = async (user) => {
  if (!confirm(`Tem a certeza que deseja apagar ${user.name}? Esta ação é irreversível.`)) return

  try {
    await apiStore.delete(`users/${user.id}`)

    // Remove from local list
    users.value = users.value.filter(u => u.id !== user.id)
    toastStore.showSuccess("Utilizador apagado com sucesso.")
  } catch (error) {
    toastStore.showError("Erro ao apagar utilizador.")
  }
}

// --- LIFECYCLE ---
onMounted(() => {
  fetchUsers() // Carrega users para tabela e estatísticas
  fetchStatistics() // Tenta carregar estatísticas gerais
})
</script>
