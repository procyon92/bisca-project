<template>
  <div
    class="relative select-none transition-all duration-300 aspect-2/3"
    :class="[
      // Default dimensions (can be overridden by parent classes)
      'w-24 md:w-32',
      'rounded-lg shadow-md bg-white',
      isInteractive ? 'cursor-pointer hover:shadow-xl' : 'cursor-default',
      // Highlight selection
      isSelected ? '-translate-y-4 shadow-2xl ring-4 ring-yellow-400 z-50' : '',
    ]"
    @click="handleClick"
  >
    <img
      v-if="isFaceDown"
      src="/public/cards/semFace.png"
      alt="Card Back"
      class="w-full h-full object-cover rounded-lg border border-slate-200"
    />

    <div v-else class="w-full h-full relative rounded-lg overflow-hidden">

      <img
        v-if="!imageError"
        :src="cardImagePath"
        :alt="`${card?.rank} of ${card?.suit}`"
        class="w-full h-full object-contain"
        @error="handleImageError"
      />

      <div
        v-else
        class="w-full h-full flex flex-col items-center justify-center border-2 border-slate-300 rounded-lg bg-slate-50"
        :class="isRed ? 'text-red-600' : 'text-slate-900'"
      >
        <div class="absolute top-1 left-1 font-bold text-lg leading-none">{{ card?.rank }}</div>
        <div class="text-4xl">{{ suitIcon }}</div>
        <div class="absolute bottom-1 right-1 font-bold text-lg leading-none rotate-180">{{ card?.rank }}</div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  card: {
    type: Object,
    default: () => ({ rank: '', suit: '' })
  },
  isFaceDown: {
    type: Boolean,
    default: false
  },
  isInteractive: {
    type: Boolean,
    default: false
  },
  isSelected: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['play'])

const imageError = ref(false)

// --- MAPPING LOGIC ---
// Maps API suit names to filename prefixes
const suitMap = {
  'Copas': 'c',
  'Ouros': 'o',
  'Espadas': 'e',
  'Paus': 'p',
  // Fallbacks for English if API changes
  'Hearts': 'c', 'Diamonds': 'o', 'Spades': 'e', 'Clubs': 'p'
}

// Maps Ranks to Filename Numbers
// Bisca Deck: A=1, 7=7, K=13, J=11, Q=12 (Standard image pack mapping)
const rankMap = {
  'A': '1',
  '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7',
  'Q': '12', // Dama
  'J': '11', // Valete
  'K': '13'  // Rei
}

const cardImagePath = computed(() => {
  if (!props.card || !props.card.suit) return ''

  const s = suitMap[props.card.suit] || 'c'
  // Use map or fallback to raw value (e.g. if rank is already "7")
  const r = rankMap[props.card.rank] || props.card.rank

  return `/img/cards/${s}${r}.png`
})

const isRed = computed(() => {
  const s = props.card?.suit
  return s === 'Copas' || s === 'Ouros' || s === 'Hearts' || s === 'Diamonds'
})

const suitIcon = computed(() => {
   switch(props.card?.suit) {
       case 'Copas': case 'Hearts': return '♥'
       case 'Ouros': case 'Diamonds': return '♦'
       case 'Espadas': case 'Spades': return '♠'
       case 'Paus': case 'Clubs': return '♣'
       default: return '?'
   }
})

const handleImageError = () => {
  // Prevent infinite loops or flashing if images are missing
  if (!imageError.value) {
    imageError.value = true
    // console.warn(`Missing card image: ${props.card?.rank} of ${props.card?.suit}`)
  }
}

const handleClick = () => {
  if (props.isInteractive && !props.isFaceDown) {
    emit('play', props.card)
  }
}
</script>
