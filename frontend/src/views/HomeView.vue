<template>
  <div class="min-h-[85vh] flex flex-col p-4 animate-in fade-in duration-500">

    <div v-if="!authStore.user" class="text-center py-10 md:py-16 max-w-4xl mx-auto space-y-4">
      <h1 class="text-5xl md:text-7xl font-black text-slate-900 tracking-tight">
        Bisca <span class="text-transparent bg-clip-text bg-linear-to-r from-indigo-600 to-purple-600">DAD</span>
      </h1>
      <p class="text-xl text-slate-600 max-w-2xl mx-auto">
        O clássico jogo de cartas português. Joga agora contra o Bot ou regista-te para desafiar amigos!
      </p>
    </div>

    <div v-else class="text-center py-8 space-y-2">
      <h1 class="text-3xl font-black text-slate-900">Olá, {{ authStore.user.nickname }}! 👋</h1>
      <p class="text-slate-500">Pronto para a próxima partida?</p>
    </div>

    <div class="grid gap-8 md:grid-cols-2 w-full max-w-5xl mx-auto mb-16">

      <Card class="w-full shadow-lg hover:shadow-xl transition-all duration-300 border-t-4 border-t-indigo-500 bg-white relative overflow-hidden group">

        <div class="absolute -right-6 -top-6 opacity-5 group-hover:opacity-10 transition-opacity rotate-12 pointer-events-none">
           <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="text-indigo-900">
             <rect width="18" height="10" x="3" y="11" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" x2="8" y1="16" y2="16"/><line x1="16" x2="16" y1="16" y2="16"/>
           </svg>
        </div>

        <CardHeader class="space-y-1 relative z-10">
          <div class="flex justify-center mb-4">
            <div class="bg-indigo-50 text-indigo-600 p-4 rounded-full shadow-sm">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>
            </div>
          </div>
          <CardTitle class="text-2xl font-bold text-center">Single Player</CardTitle>
          <CardDescription class="text-center">
            Treina contra o Bot. Sem registo necessário.
          </CardDescription>
        </CardHeader>

        <CardContent class="grid gap-6 pt-2 relative z-10">
          <div class="grid grid-cols-2 gap-4">
            <div
              v-for="variant in variants"
              :key="variant.value"
              @click="selectedVariant = variant.value"
              class="cursor-pointer border rounded-lg p-3 flex flex-col items-center gap-2 transition-all"
              :class="selectedVariant === variant.value
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600'
                : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'"
            >
              <span class="text-2xl">{{ variant.icon }}</span>
              <span class="font-bold text-sm">{{ variant.label }}</span>
            </div>
          </div>
        </CardContent>

        <CardFooter class="relative z-10">
          <Button
            class="w-full h-12 text-lg font-bold shadow-md bg-slate-900 hover:bg-slate-800 transition-all active:scale-95"
            :disabled="isLoading"
            @click="startSinglePlayer"
          >
            <span v-if="isLoading" class="animate-spin mr-2">⏳</span>
            {{ isLoading ? 'A preparar mesa...' : 'Jogar Agora 🎮' }}
          </Button>
        </CardFooter>
      </Card>

      <Card class="w-full shadow-lg hover:shadow-xl transition-all duration-300 border-t-4 border-t-green-500 bg-white flex flex-col relative overflow-hidden group">

        <div class="absolute -right-6 -top-6 opacity-5 group-hover:opacity-10 transition-opacity -rotate-12 pointer-events-none">
           <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="text-green-900">
             <circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
           </svg>
        </div>

        <CardHeader class="space-y-1 relative z-10">
          <div class="flex justify-center mb-4">
            <div class="bg-green-50 text-green-600 p-4 rounded-full shadow-sm">
               <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>
            </div>
          </div>
          <CardTitle class="text-2xl font-bold text-center">Multiplayer</CardTitle>
          <CardDescription class="text-center">
            Desafia jogadores reais e sobe no ranking.
          </CardDescription>
        </CardHeader>

        <CardContent class="flex-1 flex flex-col items-center justify-center text-center space-y-4 relative z-10">

           <div v-if="!authStore.user" class="space-y-4 px-4">
             <div class="bg-yellow-50 text-yellow-800 px-4 py-2 rounded-lg text-sm font-bold border border-yellow-200 inline-block">
               🔒 Requer Conta
             </div>
             <p class="text-slate-500 text-sm">
               Cria uma conta gratuita para acederes ao Lobby, ganhares moedas e apareceres no ranking global!
             </p>
           </div>

           <div v-else class="space-y-2">
              <div class="flex -space-x-2 justify-center py-2">
                <div class="w-8 h-8 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-xs">👤</div>
                <div class="w-8 h-8 rounded-full bg-slate-300 border-2 border-white flex items-center justify-center text-xs">👤</div>
                <div class="w-8 h-8 rounded-full bg-slate-400 border-2 border-white flex items-center justify-center text-[10px] font-bold text-white">+</div>
              </div>
              <p class="text-slate-500 text-sm">
                Há jogadores à tua espera no Lobby.
              </p>
           </div>
        </CardContent>

        <CardFooter class="relative z-10">
          <Button
            v-if="authStore.user"
            class="w-full h-12 text-lg font-bold shadow-md bg-green-600 hover:bg-green-700 text-white transition-all active:scale-95"
            @click="goToLobby"
          >
            Ir para o Lobby 🚀
          </Button>
          <div v-else class="w-full grid grid-cols-2 gap-3">
            <Button variant="outline" @click="$router.push('/login')">Entrar</Button>
            <Button class="bg-green-600 hover:bg-green-700 text-white" @click="$router.push('/register')">Criar Conta</Button>
          </div>
        </CardFooter>
      </Card>

    </div>

    <section v-if="!authStore.user" class="w-full max-w-3xl mx-auto px-4 pb-20">
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <span>🏆</span> Hall of Fame
        </h2>
        <Button variant="link" @click="$router.push('/leaderboard')">Ver Ranking →</Button>
      </div>

      <LeaderboardTable
        :items="topPlayers"
        :is-loading="isLoadingStats"
        value-key="total_wins"
        label="Vitórias"
      />
    </section>

  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAPIStore } from '@/services/api'
import { useGameStore } from '@/stores/game'
import socketService from '@/services/socket'

import LeaderboardTable from '@/components/stats/LeaderboardTable.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const router = useRouter()
const authStore = useAuthStore()
const apiStore = useAPIStore()
const gameStore = useGameStore()

// Estado-
const isLoading = ref(false)
const isLoadingStats = ref(false)
const topPlayers = ref([])
const selectedVariant = ref('9')

const variants = [
  { value: '3', label: 'Bisca de 3', icon: '🃏' },
  { value: '9', label: 'Bisca de 9', icon: '🎴' },
]

// --- AÇÕES ---

const goToLobby = () => {
  router.push('/lobby')
}

const startSinglePlayer = () => {
  if (isLoading.value) return
  isLoading.value = true

  // 1. Garantir conexão Socket
  socketService.init()

  // 2. Criar Jogo Singleplayer (Funciona para Anon e Auth)
  // O servidor cria a sala com o Bot
  socketService.createGame({
    type: selectedVariant.value,
    mode: 'single'
  })
}

// Redirecionar quando o jogo for criado
watch(
  () => gameStore.activeMultiplayerGame,
  (newGame) => {
    if (newGame) {
      isLoading.value = false
      router.push('/game')
    }
  }
)

// --- LOAD DATA (Stats para a Home) ---
onMounted(() => {
  if (!authStore.user) {
    isLoadingStats.value = true
    apiStore.get('leaderboard?limit=3')
      .then(res => { topPlayers.value = res.data.data || res.data })
      .catch(err => console.error("Erro stats home:", err))
      .finally(() => isLoadingStats.value = false)
  }
})
</script>
