<template>
  <div
    class="relative select-none transition-all duration-300 aspect-2/3 rounded-lg"
    :class="[
      'w-24 md:w-32',
      /* NF5: Feedback visual claro para interações do utilizador */
      isInteractive && !isFaceDown ? 'cursor-pointer hover:-translate-y-2' : 'cursor-default',
      isSelected ? '-translate-y-4 z-50' : '',
    ]"
    @click="handleClick"
  >
    <img
      :src="isFaceDown ? '/img/cards/semFace.png' : cardImagePath"
      :alt="isFaceDown ? 'Costas da carta' : `${card?.rank} de ${card?.suit}`"
      class="w-full h-full object-contain transition-all duration-300"
      :class="[
        'drop-shadow-[0_4px_6px_rgba(0,0,0,0.4)]',
        isSelected ? 'drop-shadow-[0_0_15px_rgba(250,204,21,0.8)]' : 'hover:drop-shadow-[0_10px_15px_rgba(0,0,0,0.5)]'
      ]"
      loading="eager"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'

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

// Mapeamento suporta Português e Inglês para flexibilidade da API
const suitMap = {
  'Copas': 'c', 'Ouros': 'o', 'Espadas': 'e', 'Paus': 'p',
  'Hearts': 'c', 'Diamonds': 'o', 'Spades': 'e', 'Clubs': 'p'
}

// Bisca: 1 (Ás), 7 (Manilha), 13 (Rei), 11 (Valete), 12 (Dama)
const rankMap = {
  'A': '1', 'Q': '12', 'J': '11', 'K': '13',
  '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7'
}

const cardImagePath = computed(() => {
  if (!props.card?.suit || !props.card?.rank) return '/img/cards/semFace.png'
  const s = suitMap[props.card.suit] || 'c'
  const r = rankMap[props.card.rank] || props.card.rank
  return `/img/cards/${s}${r}.png`
})

const handleClick = () => {
  // Apenas emite se for interativo (turno do jogador) e a carta estiver visível
  if (props.isInteractive && !props.isFaceDown) {
    emit('play', props.card.id)
  }
}
</script>
