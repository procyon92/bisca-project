<template>
  <div class="flex-1 flex flex-col h-full w-full font-sans overflow-hidden bg-slate-200">
    <header
      class="bg-white border-b border-slate-300 px-4 py-2 shadow-sm flex items-center justify-between z-30 h-16"
    >
      <div class="flex items-center gap-3">
        <span class="text-2xl">🃏</span>
        <div class="flex flex-col">
          <span class="font-bold text-slate-800 leading-none">Bisca DAD</span>
          <span class="text-[10px] uppercase text-indigo-600 font-bold tracking-tighter mt-1">
            {{ isMatch ? 'Modo Partida (Match)' : 'Jogo Simples (Standalone)' }}
          </span>
        </div>
      </div>

      <ScoreBoard
        :myScore="myScore"
        :opponentScore="opponentScore"
        :myMarks="myMarks"
        :opponentMarks="opponentMarks"
        :isMatch="isMatch"
        :trumpSuit="trumpSuit"
      />
    </header>

    <main class="flex-1 relative flex items-center justify-center p-2 md:p-6 overflow-hidden">
      <div
        class="w-full h-full max-w-6xl aspect-video bg-emerald-800 rounded-[4rem] border-12 border-amber-900 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative flex flex-col justify-between py-8 overflow-hidden"
      >
        <div
          class="absolute inset-0 opacity-20 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/felt.png')]"
        ></div>

        <button
          v-if="game.status === 'Playing' || game.status === 'PL'"
          @click="$emit('resign')"
          class="absolute top-6 right-10 z-30 bg-black/20 hover:bg-red-600/40 text-white/50 hover:text-white px-4 py-2 rounded-full border border-white/10 text-[9px] font-black uppercase tracking-widest transition-all"
        >
          Desistir da Partida
        </button>

        <div class="relative z-10 flex justify-center h-24">
          <div class="transform rotate-180 transition-all duration-500">
            <PlayerHand :cards="opponentHandArray" :isFaceDown="true" class="scale-75" />
          </div>
        </div>

        <div class="flex-1 flex items-center justify-center relative px-32">
          <div
            v-if="game.mode === 'multi' && !game.player2?.isBot"
            class="absolute left-10 top-1/2 -translate-y-1/2 z-30"
          >
            <GameTimer
              :turnDeadline="game?.turnDeadline"
              :isMyTurn="isMyTurn"
              :opponentName="opponentName"
              class="scale-90"
            />
          </div>

          <div class="relative w-full h-full flex items-center justify-center pointer-events-none">
            <div
              v-if="tableCards.length === 0"
              class="border-2 border-dashed border-white/10 rounded-xl w-24 h-36 flex items-center justify-center text-white/10 text-[10px] font-black uppercase tracking-widest"
            >
              Vaza
            </div>

            <transition-group name="pop">
              <div
                v-if="opponentPlayedCard"
                :key="'opp-' + opponentPlayedCard.card.code"
                class="absolute left-[32%] top-1/2 -translate-y-1/2 z-20"
              >
                <p
                  class="absolute -top-10 left-1/2 -translate-x-1/2 text-white/80 text-[10px] font-black uppercase tracking-widest bg-black/30 px-3 py-1 rounded-full whitespace-nowrap"
                >
                  {{ opponentName }}
                </p>
                <PlayingCard
                  :card="opponentPlayedCard.card"
                  class="shadow-2xl transform rotate-3 scale-110"
                />
              </div>

              <div
                v-if="myPlayedCard"
                :key="'me-' + myPlayedCard.card.code"
                class="absolute right-[32%] top-1/2 -translate-y-1/2 z-20"
              >
                <PlayingCard
                  :card="myPlayedCard.card"
                  class="shadow-2xl transform -rotate-2 scale-110"
                />
              </div>
            </transition-group>
          </div>

          <transition name="fade">
            <div v-if="deckCount > 0" class="absolute right-8 top-1/2 -translate-y-1/2 z-10">
              <TrumpCard :card="trumpCard" :deck-count="deckCount" />
            </div>
          </transition>
        </div>

        <div class="relative z-30 flex justify-center">
          <PlayerHand :cards="myHand" :isInteractive="isMyTurn" @play-card="handlePlayCard" />
        </div>
      </div>
    </main>

    <div
      v-if="!isMyTurn && (game.status === 'Playing' || game.status === 'PL')"
      class="fixed bottom-10 left-1/2 -translate-x-1/2 z-40 bg-black/80 backdrop-blur-md text-white px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/10 shadow-2xl"
    >
      A aguardar {{ opponentName }}...
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import PlayerHand from './PlayerHand.vue'
import PlayingCard from './PlayingCard.vue'
import ScoreBoard from './ScoreBoard.vue'
import GameTimer from './GameTimer.vue'
import TrumpCard from './TrumpCard.vue'

const props = defineProps({
  game: { type: Object, required: true },
  myID: { type: [String, Number], required: true },
  opponentName: { type: String, default: 'Oponente' },
})

const emit = defineEmits(['play-card', 'resign'])

/**
 * NORMALIZAÇÃO DE DADOS (G3/G4)
 */
const myNormalizedID = computed(() => String(props.myID))

const isPlayer1 = computed(() => {
  const p1Id = props.game?.player1?.id || props.game?.player1_user_id
  return String(p1Id) === myNormalizedID.value
})

// Pontuação do jogo atual
const myScore = computed(() =>
  isPlayer1.value ? props.game?.player1_points || 0 : props.game?.player2_points || 0,
)
const opponentScore = computed(() =>
  isPlayer1.value ? props.game?.player2_points || 0 : props.game?.player1_points || 0,
)

// Lógica de Match (G3)
const isMatch = computed(
  () => !!(props.game?.match_id || props.game?.game_match_id || props.game?.isMatch),
)

const myMarks = computed(() =>
  isPlayer1.value ? props.game?.player1_marks || 0 : props.game?.player2_marks || 0,
)
const opponentMarks = computed(() =>
  isPlayer1.value ? props.game?.player2_marks || 0 : props.game?.player1_marks || 0,
)

// Elementos do Baralho
const trumpSuit = computed(() => props.game?.trumpSuit || '')
const trumpCard = computed(() => props.game?.trumpCard || null)
const deckCount = computed(() => props.game?.deck?.length ?? (props.game?.deckCount || 0))

/**
 * GESTÃO DAS MÃOS (NF9)
 */
const myHand = computed(() => {
  if (!props.game) return []
  return isPlayer1.value
    ? props.game.player1Hand || props.game.player1_hand || []
    : props.game.player2Hand || props.game.player2_hand || []
})

const opponentHandArray = computed(() => {
  if (!props.game) return []
  const count = isPlayer1.value
    ? props.game.player2Hand?.length || props.game.player2_hand?.length || 0
    : props.game.player1Hand?.length || props.game.player1_hand?.length || 0
  // Gera cartas "fantasma" para o verso da mão do oponente
  return Array.from({ length: count }, (_, i) => ({ code: 'semFace', id: `back-${i}` }))
})

/**
 * LÓGICA DA VAZA (TABLE)
 */
const tableCards = computed(() => props.game?.table || [])

const myPlayedCard = computed(() =>
  tableCards.value.find((c) => String(c.playerId) === myNormalizedID.value),
)
const opponentPlayedCard = computed(() =>
  tableCards.value.find((c) => String(c.playerId) !== myNormalizedID.value),
)

/**
 * TURNO E INTERAÇÃO
 */
const isMyTurn = computed(() => {
  const turnId = props.game?.turnPlayerId || props.game?.turn_player_id
  return String(turnId) === myNormalizedID.value
})

const handlePlayCard = (card) => {
  if (isMyTurn.value) emit('play-card', card)
}
</script>

<style scoped>
/* Animação pop-in das cartas jogadas na mesa */
.pop-enter-active {
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.pop-enter-from {
  opacity: 0;
  transform: translateY(100px) scale(0.5);
}

/* Estilo para a mesa (border amber simulate wood) */
.border-12 {
  border-width: 12px;
}
</style>
