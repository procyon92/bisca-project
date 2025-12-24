<template>
  <div class="bg-white rounded-lg border-2 border-slate-300 flex flex-col items-center justify-center h-32 select-none relative overflow-hidden bg-contain bg-center bg-no-repeat"
       :class="{'bg-red-50 text-red-600': isRed, 'bg-slate-50 text-slate-800': !isRed}">
      
      <div class="absolute top-1 left-1 font-bold text-lg leading-none">{{ card.rank }}</div>
      <div class="text-4xl">{{ suitIcon }}</div>
      <div class="absolute bottom-1 right-1 font-bold text-lg leading-none rotate-180">{{ card.rank }}</div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps(['card'])

const isRed = computed(() => props.card.suit === 'Copas' || props.card.suit === 'Ouros')

const suitIcon = computed(() => {
    switch(props.card.suit) {
        case 'Copas': return '♥'
        case 'Ouros': return '♦'
        case 'Espadas': return '♠'
        case 'Paus': return '♣'
        default: return '?'
    }
})
</script>