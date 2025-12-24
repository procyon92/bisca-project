<template>
  <div class="flex-1 flex flex-col h-full w-full font-sans">

    <header
      class="bg-white border-b border-slate-200 px-4 md:px-6 py-3 shadow-sm flex items-center justify-between z-20 relative h-20">

      <div class="font-bold text-slate-700 flex items-center gap-2">
        <span class="bg-indigo-100 text-indigo-700 p-2 rounded-lg text-xl">🃏</span>
        <div class="flex flex-col leading-tight">
          <span class="hidden md:inline text-lg">Bisca DAD</span>
          <span class="text-xs text-slate-400 font-normal uppercase tracking-wider">
            {{ isMatch ? 'Partida (Match)' : 'Jogo Simples' }}
          </span>
        </div>
      </div>

      <div
        class="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-full max-w-[200px] flex justify-center pointer-events-none">
        <div class="pointer-events-auto w-full">
          <GameTimer :turnDeadline="game?.turnDeadline" :isMyTurn="isMyTurn" :opponentName="opponentName" />
        </div>
      </div>

      <ScoreBoard :myScore="myScore" :opponentScore="opponentScore" :myMarks="myMarks" :opponentMarks="opponentMarks"
        :trumpSuit="trumpSuit" :isMatch="isMatch" />
    </header>

    <main class="flex-1 relative overflow-hidden flex flex-col items-center justify-center p-4 bg-slate-100">

      <div
        class="w-full max-w-7xl aspect-video bg-green-900 rounded-[3rem] border-8 border-[#3f2e22] shadow-2xl relative overflow-hidden isolate flex">

        <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,#1a5d3a_0%,#0f3923_100%)] z-[-1]"></div>

        <div class="w-full h-full grid grid-cols-12 relative z-10">

          <div class="col-span-9 flex flex-col justify-between h-full py-6 px-8 relative">

            <div class="flex justify-center transform rotate-180 scale-75 origin-bottom">
              <PlayerHand :cards="new Array(opponentHandCount).fill({})" :isFaceDown="true" />
            </div>

            <div class="flex-1 w-full flex flex-col items-center justify-center relative min-h-40">

              <div v-if="!opponentPlayedCard && !myPlayedCard"
                class="opacity-10 border-2 border-dashed border-white rounded-lg w-24 h-36 flex items-center justify-center">
                <span class="text-white font-bold uppercase tracking-widest text-xs">Mesa</span>
              </div>

              <div class="flex items-center justify-center gap-8 md:gap-16 relative z-10">
                <div v-if="opponentPlayedCard" class="relative">
                  <span
                    class="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] bg-black/50 text-white px-2 py-0.5 rounded-full whitespace-nowrap">{{
                    opponentName }}</span>
                  <PlayingCard :card="opponentPlayedCard.card" class="transform rotate-6 shadow-2xl" />
                </div>

                <div v-if="myPlayedCard" class="relative">
                  <span
                    class="absolute -bottom-3 left-1/2 -translate-x-1/2 text-[10px] bg-green-600 text-white px-2 py-0.5 rounded-full whitespace-nowrap">Tu</span>
                  <PlayingCard :card="myPlayedCard.card" class="transform -rotate-3 shadow-2xl" />
                </div>
              </div>
            </div>

            <div class="flex justify-center w-full px-4 z-20">
              <PlayerHand :cards="myHand" :isInteractive="isMyTurn" @play-card="handlePlayCard" />
            </div>
          </div>

          <div
            class="col-span-3 border-l border-white/10 bg-black/10 backdrop-blur-sm flex flex-col items-center justify-center py-8 gap-4">

            <TrumpCard :card="trumpCard" :deck-count="deckCount" class="scale-90 md:scale-100" />
            <div v-if="trumpSuit"
              class="bg-black/40 px-3 py-1 rounded-full text-white text-xs font-bold flex items-center gap-2">
              <span>Trunfo:</span>
              <span :class="isRedSuit(trumpSuit) ? 'text-red-400' : 'text-blue-300'">
                {{ getSuitIcon(trumpSuit) }} {{ trumpSuit }}
              </span>
            </div>

          </div>
        </div>

      </div>
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import PlayerHand from './PlayerHand.vue'
import PlayingCard from './PlayingCard.vue'
import ScoreBoard from './ScoreBoard.vue'
import GameTimer from './GameTimer.vue'

const props = defineProps({
  game: { type: Object, required: true },
  myID: { type: [String, Number], required: true },
  opponentName: { type: String, default: 'Oponente' }
})

const emit = defineEmits(['play-card'])

// --- COMPUTED HELPERS ---

const isPlayer1 = computed(() => Number(props.game?.player1_user_id) === Number(props.myID))

// Pontos do Jogo Atual (0 - 120)
const myScore = computed(() => isPlayer1.value ? props.game?.player1_points || 0 : props.game?.player2_points || 0)
const opponentScore = computed(() => isPlayer1.value ? props.game?.player2_points || 0 : props.game?.player1_points || 0)

// Marcas da Partida (0 - 4) - Requisito G3/G4
// Nota: O objeto game deve trazer info da match se aplicável
const isMatch = computed(() => !!props.game?.match_id)
const myMarks = computed(() => isPlayer1.value ? props.game?.player1_marks || 0 : props.game?.player2_marks || 0)
const opponentMarks = computed(() => isPlayer1.value ? props.game?.player2_marks || 0 : props.game?.player1_marks || 0)

// Estado do Jogo
const trumpSuit = computed(() => props.game?.trumpSuit || '')
const trumpCard = computed(() => props.game?.trumpCard || null)
const deckCount = computed(() => props.game?.deck?.length || 0)

// Mãos
const myHand = computed(() => isPlayer1.value ? props.game?.player1Hand : props.game?.player2Hand || [])
const opponentHandCount = computed(() => {
  const hand = isPlayer1.value ? props.game?.player2Hand : props.game?.player1Hand
  return hand ? hand.length : 0
})

// Mesa
const tableCards = computed(() => props.game?.table || [])
const myPlayedCard = computed(() => tableCards.value.find(c => Number(c.playerId) === Number(props.myID)))
const opponentPlayedCard = computed(() => tableCards.value.find(c => Number(c.playerId) !== Number(props.myID)))

// Turno
const isMyTurn = computed(() => Number(props.game?.turnPlayerId) === Number(props.myID))

// --- ACTIONS ---

const handlePlayCard = (card) => {
  if (isMyTurn.value) {
    emit('play-card', card)
  }
}

// --- UTILS ---
const isRedSuit = (suit) => ['Copas', 'Ouros', 'Hearts', 'Diamonds'].includes(suit)
const getSuitIcon = (suit) => {
  const icons = { 'Copas': '♥', 'Ouros': '♦', 'Espadas': '♠', 'Paus': '♣' }
  return icons[suit] || '?'
}
</script>
