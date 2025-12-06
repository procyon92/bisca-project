<template>
  <div class="container mx-auto p-6 max-w-4xl">
    <h1 class="text-3xl font-bold mb-6 flex items-center gap-2">
      <span class="text-4xl">🌍</span> Lobby Multiplayer
    </h1>

    <div class="grid md:grid-cols-3 gap-8">
      
      <Card class="md:col-span-1 h-fit shadow-md">
        <CardHeader>
          <CardTitle>Criar Novo Jogo</CardTitle>
          <CardDescription>Escolhe a variante e aguarda um oponente.</CardDescription>
        </CardHeader>
        <CardContent class="grid gap-3">
          <Button 
            variant="outline" 
            class="h-16 justify-start px-4 border-2 hover:border-primary hover:bg-primary/5"
            @click="createNewGame('3')"
          >
            <span class="text-2xl mr-3">🃏</span>
            <div class="text-left">
              <div class="font-bold">Bisca de 3</div>
              <div class="text-xs text-muted-foreground">Rápido e tático</div>
            </div>
          </Button>

          <Button 
            variant="outline" 
            class="h-16 justify-start px-4 border-2 hover:border-primary hover:bg-primary/5"
            @click="createNewGame('9')"
          >
            <span class="text-2xl mr-3">🎴</span>
            <div class="text-left">
              <div class="font-bold">Bisca de 9</div>
              <div class="text-xs text-muted-foreground">Clássico e longo</div>
            </div>
          </Button>
        </CardContent>
      </Card>

      <Card class="md:col-span-2 shadow-md min-h-[400px]">
        <CardHeader>
          <CardTitle class="flex justify-between items-center">
            <span>Jogos Disponíveis</span>
            <span class="text-sm font-normal bg-slate-100 px-3 py-1 rounded-full">
              {{ availableGames.length }} online
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          
          <div v-if="availableGames.length === 0" class="flex flex-col items-center justify-center h-64 text-slate-400">
            <span class="text-4xl mb-2">😴</span>
            <p>Não há jogos à espera.</p>
            <p class="text-sm">Cria tu um!</p>
          </div>

          <div v-else class="grid gap-3">
            <div 
              v-for="game in availableGames" 
              :key="game.id"
              class="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 transition-colors bg-white"
            >
              <div class="flex items-center gap-4">
                <div class="bg-blue-100 text-blue-700 font-bold px-3 py-2 rounded text-sm">
                  ID: {{ game.id }}
                </div>
                <div>
                  <p class="font-bold text-slate-800">
                    {{ game.difficulty === '3' ? 'Bisca de 3' : 'Bisca de 9' }}
                  </p>
                  <p class="text-xs text-slate-500">
                    Criado por: <span class="font-medium text-slate-700">{{ game.creatorName || 'Jogador' }}</span>
                  </p>
                </div>
              </div>

              <Button @click="joinGame(game.id)">
                Entrar 🚀
              </Button>
            </div>
          </div>

        </CardContent>
      </Card>

    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useSocketStore } from '@/stores/socket'
import { useGameStore } from '@/stores/game'
import { useAuthStore } from '@/stores/auth'

// UI Components
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'

const socketStore = useSocketStore()
const gameStore = useGameStore()
const authStore = useAuthStore()

// Filtra jogos para não mostrar os meus próprios jogos ou jogos cheios
const availableGames = computed(() => {
  return gameStore.multiplayerGames.filter(g => 
    g.status === 'pending' && // Só jogos à espera
    g.creator !== authStore.user?.id // Não mostrar os meus (opcional)
  )
})

const createNewGame = (difficulty) => {
  socketStore.createGame(difficulty)
}

const joinGame = (gameId) => {
  socketStore.joinGame(gameId)
}
</script>