<template>
  <div class="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
    
    <Card v-if="gameStatus === 'pending'" class="w-full max-w-md text-center shadow-xl border-dashed border-2 border-slate-300">
      <CardHeader>
        <div class="mx-auto bg-blue-100 p-4 rounded-full w-20 h-20 flex items-center justify-center mb-4 animate-pulse">
          <span class="text-4xl">⏳</span>
        </div>
        <CardTitle class="text-2xl">À espera de oponente...</CardTitle>
        <CardDescription>
          Jogo #{{ game?.id }} • Bisca de {{ game?.difficulty }}
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <p class="text-slate-600">Aguarda que alguém entre pelo Lobby.</p>
        <Button variant="outline" @click="router.push('/lobby')">Voltar ao Lobby</Button>
      </CardContent>
    </Card>

    <div v-else-if="gameStatus === 'playing'" class="w-full max-w-7xl aspect-[16/9] bg-green-900 rounded-[3rem] border-8 border-[#3f2e22] shadow-2xl relative overflow-hidden isolate flex">
        
        <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,_#1a5d3a_0%,_#0f3923_100%)] z-[-1]"></div>
        <div class="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/felt.png')] z-[-1] pointer-events-none"></div>
        <div class="absolute inset-0 flex items-center justify-center pointer-events-none opacity-5 z-0">
           <span class="text-[15rem] text-white">{{ getSuitIcon(game.trumpSuit) }}</span>
        </div>

        <div class="w-full h-full grid grid-cols-12 relative z-10">
            
            <div class="col-span-9 flex flex-col justify-between h-full py-6 px-8 relative">
                
                <div class="flex justify-center">
                    <div class="flex -space-x-8">
                        <div v-for="(_, index) in enemyHandCount" :key="index"
                             class="w-16 h-24 md:w-20 md:h-28 rounded-lg shadow-lg border-2 border-white bg-blue-900 relative"
                             :style="{ transform: `translateY(${index % 2 === 0 ? '0px' : '4px'})` }">
                             <div class="w-full h-full opacity-40 bg-[url('/pattern.png')] bg-repeat bg-[length:12px_12px] rounded-md"></div>
                        </div>
                    </div>
                    <div class="text-white/50 text-xs font-bold mt-2 absolute top-2 right-4">
                        {{ opponentName }}
                    </div>
                </div>

                <div class="flex-1 w-full flex items-center justify-center relative">
                    <div v-if="game.table.length === 0" class="absolute border-2 border-dashed border-white/10 rounded-xl w-40 h-28 flex items-center justify-center text-white/20 text-xs uppercase font-bold">
                        Mesa Vazia
                    </div>
                    
                    <div class="flex gap-8">
                        <div v-for="card in game.table" :key="card.id" class="relative">
                            <img :src="getCardImagePath(card)" class="h-36 w-auto object-contain rounded-lg shadow-2xl" />
                        </div>
                    </div>
                </div>

                <div class="flex justify-center w-full px-4">
                    <div class="flex -space-x-10 hover:space-x-[-2rem] transition-all duration-300 py-4">
                       <div v-for="(card, index) in myHand" :key="card.id"
                            @click="playCard(card)"
                            class="relative transition-all duration-200 transform hover:-translate-y-10 hover:z-20 cursor-pointer">
                          <img :src="getCardImagePath(card)" 
                               class="h-32 md:h-48 w-auto object-contain rounded-xl shadow-lg bg-white border border-slate-200" />
                       </div>
                    </div>
                </div>
            </div>

            <div class="col-span-3 border-l border-white/10 bg-black/10 backdrop-blur-sm flex flex-col items-center justify-center py-8">
                <div class="mb-8 px-4 py-2 rounded-full border shadow-sm text-sm font-bold text-center w-3/4"
                     :class="isMyTurn ? 'bg-green-100 text-green-700 border-green-300' : 'bg-orange-100 text-orange-700 border-orange-300'">
                    {{ isMyTurn ? 'A TUA VEZ!' : `Vez de ${opponentName}` }}
                </div>

                <div class="relative w-24 h-32 flex items-center justify-center scale-110">
                    <div v-if="game.trumpCard" class="absolute inset-0 flex items-center justify-center z-0 transform -translate-x-12 rotate-90">
                       <img :src="getCardImagePath(game.trumpCard)" class="w-20 h-auto rounded-lg shadow-md brightness-90 border-2 border-white" />
                    </div>
                    <div class="relative z-10 w-full h-full bg-blue-900 border-2 border-white rounded-lg shadow-xl flex items-center justify-center">
                       <div class="w-full h-full opacity-40 bg-[url('/pattern.png')] bg-repeat bg-[length:12px_12px] rounded-md"></div>
                       <span class="absolute text-white font-bold">{{ game.deck.length }}</span>
                    </div>
                </div>
            </div>

        </div>
    </div>

  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '@/stores/game'
import { useAuthStore } from '@/stores/auth'
import { useSocketStore } from '@/stores/socket'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'

const router = useRouter()
const gameStore = useGameStore()
const authStore = useAuthStore()
const socketStore = useSocketStore()

// --- COMPUTEDS ---
const game = computed(() => gameStore.activeMultiplayerGame)
const gameStatus = computed(() => game.value?.status)
const myID = computed(() => authStore.user?.id)

// Sou o Player 1?
const amIPlayer1 = computed(() => game.value?.player1?.id === myID.value)

// Minhas Cartas (Filtra do objeto do jogo)
const myHand = computed(() => {
    if (!game.value) return []
    return amIPlayer1.value ? game.value.player1Hand : game.value.player2Hand
})

// Cartas do Oponente (Apenas número para desenhar as costas)
const enemyHandCount = computed(() => {
    if (!game.value) return 0
    return amIPlayer1.value ? game.value.player2Hand.length : game.value.player1Hand.length
})

const opponentName = computed(() => {
    if (!game.value) return 'Oponente'
    return amIPlayer1.value 
        ? (game.value.player2?.nickname || 'Jogador 2') 
        : (game.value.player1?.nickname || 'Jogador 1')
})

const isMyTurn = computed(() => game.value?.currentTurn === myID.value)

// --- ACTIONS ---
const playCard = (card) => {
    if (!isMyTurn.value) return // Bloqueio simples no frontend
    console.log("A jogar carta:", card)
    // socketStore.playCard(game.value.id, card) // A implementar depois
}

// --- HELPERS VISUAIS (IGUAL AO SINGLE PLAYER) ---
const getSuitIcon = (suit) => {
  const icons = { 'Copas': '♥', 'Ouros': '♦', 'Espadas': '♠', 'Paus': '♣' }
  return icons[suit] || '?'
}

const getCardImagePath = (card) => {
  if (!card) return '/cards/back.png'
  const suitMap = { 'Copas': 'c', 'Ouros': 'o', 'Espadas': 'e', 'Paus': 'p' }
  const rankMap = { 'A': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', 'Q': '12', 'J': '11', 'K': '13' }
  return `/cards/${suitMap[card.suit]}${rankMap[card.rank]}.png`
}

onMounted(() => {
  if (!gameStore.activeMultiplayerGame) router.push('/lobby')
})
</script>