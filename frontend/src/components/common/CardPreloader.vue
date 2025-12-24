<template>
  <div class="hidden-preload">
    <img v-for="img in allCardImages" :key="img" :src="img" alt="" />
  </div>
</template>

<script setup>
// Naipes: c=Copas, o=Ouros, e=Espadas, p=Paus
const suits = ['c', 'o', 'e', 'p']

// Ranks: 1-7 (Numéricas), 11 (Valete), 12 (Dama), 13 (Rei)
// O 8, 9 e 10 são removidos no baralho de Bisca 
const ranks = ['1', '2', '3', '4', '5', '6', '7', '11', '12', '13']

const allCardImages = []

// Gerar todos os caminhos: /img/cards/c1.png ... /img/cards/p13.png
suits.forEach(suit => {
  ranks.forEach(rank => {
    // Ajusta a extensão se as tuas imagens forem .jpg ou .svg
    allCardImages.push(`/img/cards/${suit}${rank}.png`)
  })
})

// Adicionar costas e padrões genéricos
allCardImages.push('/img/cards/semFace.png') // Carta placeholder
allCardImages.push('/img/cards/back.png')    // Costas da carta (se existir)
allCardImages.push('/img/cards/pattern.png') // Padrão da mesa (se existir)

</script>

<style scoped>
.hidden-preload {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  z-index: -1;
  opacity: 0;
  visibility: hidden;
}
</style>
