<template>
  <div class="relative flex justify-center items-end h-40 md:h-48 w-full z-10">

    <div
      v-if="cards.length === 0"
      class="absolute bottom-10 bg-red-500/80 text-white px-4 py-2 rounded-lg backdrop-blur-sm text-sm font-bold animate-pulse"
    >
      ⚠️ A aguardar cartas...
    </div>

    <div
      class="flex transition-all duration-500 ease-out py-4"
      :class="[
        // Tighter spacing for 9 cards (Bisca de 9), looser for 3 cards
        cards.length > 5 ? '-space-x-8 md:-space-x-12' : '-space-x-4 md:-space-x-8',
        // Expands slightly on hover if it's my turn for better selection
        isInteractive ? 'hover:-space-x-6 md:hover:-space-x-8' : ''
      ]"
    >
      <PlayingCard
        v-for="(card, index) in cards"
        :key="card.id || index"
        :card="card"
        :isInteractive="isInteractive"
        :isFaceDown="isFaceDown"
        :style="getCardStyle(index)"
        class="origin-bottom transition-all duration-300 shadow-md"
        :class="[
            // Lift card on hover only if interactive
            isInteractive
              ? 'hover:rotate-0! hover:-translate-y-8! hover:z-50! hover:shadow-xl cursor-pointer'
              : 'cursor-default'
        ]"
        @play="onPlayCard"
      />
    </div>
  </div>
</template>

<script setup>
import PlayingCard from './PlayingCard.vue'

const props = defineProps({
  cards: {
    type: Array,
    default: () => []
  },
  isInteractive: {
    type: Boolean,
    default: false
  },
  isFaceDown: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['play-card'])

const onPlayCard = (card) => {
  if (props.isInteractive) {
    emit('play-card', card)
  }
}

/**
 * Calculates the rotation and vertical offset to create a "Fan" effect.
 * Dynamic based on hand size (looks good for 3 or 9 cards).
 */
const getCardStyle = (index) => {
  const total = props.cards.length
  const middle = (total - 1) / 2

  // Calculate spread: wider spread for fewer cards
  const spread = total > 5 ? 3 : 5

  // Rotation relative to center
  const rotate = (index - middle) * spread

  // Arch effect (center cards higher than edges)
  // We use absolute value of distance from middle
  const yOffset = Math.abs(index - middle) * (total > 5 ? 3 : 5)

  return {
    zIndex: index, // Default stacking order
    transform: `rotate(${rotate}deg) translateY(${yOffset}px)`
  }
}
</script>
