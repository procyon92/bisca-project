<template>
  <div class="relative flex justify-center items-end h-40 md:h-48 w-full z-10 select-none">

    <div
      v-if="cards.length === 0"
      class="absolute bottom-10 bg-slate-800/80 text-white px-4 py-2 rounded-lg backdrop-blur-sm text-xs font-bold animate-pulse"
    >
      A aguardar distribuição...
    </div>

    <div
      class="flex transition-all duration-500 ease-out py-4"
      :class="[
        // G3: Espaçamento dinâmico para Bisca de 3 ou Bisca de 9
        cards.length > 5 ? '-space-x-10 md:-space-x-14' : '-space-x-4 md:-space-x-8',
        // NF5: Melhora a seleção quando é o turno do jogador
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
            // NF5: Feedback visual ao passar o rato (apenas se for o turno)
            isInteractive
              ? 'hover:rotate-0! hover:-translate-y-10! hover:z-50! hover:shadow-2xl cursor-pointer'
              : 'cursor-default'
        ]"
        @play="onPlayCard"
      />
    </div>
  </div>
</template>

<script setup>
import PlayingCard from './PlayingCard.vue'

/**
 * G3: Gere a exibição das cartas na mão do jogador ou oponente.
 * NF9: Suporta exibição "Face Down" para ocultar cartas do adversário.
 */
const props = defineProps({
  cards: {
    type: Array,
    default: () => []
  },
  isInteractive: {
    type: Boolean,
    default: false // Só é true se for o turno do utilizador (G3)
  },
  isFaceDown: {
    type: Boolean,
    default: false // True para oponente, false para o utilizador (NF9)
  }
})

const emit = defineEmits(['play-card'])

/**
 * G3: Emite o evento de jogada. A lógica de validação (assistir)
 * é processada pelo servidor via socket.
 */
const onPlayCard = (card) => {
  if (props.isInteractive) {
    emit('play-card', card)
  }
}

/**
 * NF4/NF5: Calcula a rotação e o arco da mão para realismo visual.
 * Adapta o ângulo conforme o número de cartas (3 ou 9).
 */
const getCardStyle = (index) => {
  const total = props.cards.length
  if (total === 0) return {}

  const middle = (total - 1) / 2

  // Rotação: Spread menor para 9 cartas, maior para 3 cartas
  const spread = total > 5 ? 3 : 6
  const rotate = (index - middle) * spread

  // Efeito de Arco: As cartas das extremidades descem ligeiramente
  const yOffset = Math.abs(index - middle) * (total > 5 ? 4 : 8)

  return {
    zIndex: index,
    transform: `rotate(${rotate}deg) translateY(${yOffset}px)`
  }
}
</script>
