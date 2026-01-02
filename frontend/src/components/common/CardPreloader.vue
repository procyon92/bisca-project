<template>
  <div class="hidden-preload" aria-hidden="true">
    <img
      v-for="img in allCardImages"
      :key="img"
      :src="img"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'

const suits = ['c', 'o', 'e', 'p']
const ranks = ['1', '2', '3', '4', '5', '6', '7', '11', '12', '13']

// Usar computed para evitar que o array seja regenerado, o que causaria novos pedidos
const allCardImages = computed(() => {
  const images = []
  suits.forEach(suit => {
    ranks.forEach(rank => {
      images.push(`/img/cards/${suit}${rank}.png`)
    })
  })
  images.push('/img/cards/semFace.png')
  return images
})
</script>

<style scoped>
.hidden-preload {
  position: fixed; /* Mudar de absolute para fixed ajuda a manter o elemento no DOM */
  top: -100px;
  left: -100px;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0.01;
  pointer-events: none;
}
</style>
