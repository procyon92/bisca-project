<template>
  <div class="flex items-center gap-2 md:gap-4">

    <div class="hidden md:flex items-center gap-3 bg-slate-900 text-white px-3 py-2 rounded-lg shadow-md min-w-[100px]">
      <div class="text-2xl" :class="isRedSuit ? 'text-red-500' : 'text-white'">
        {{ suitIcon }}
      </div>
      <div class="flex flex-col leading-none">
        <span class="text-[10px] uppercase font-bold text-slate-400">Trunfo</span>
        <span class="font-bold text-sm">{{ trumpSuit || '---' }}</span>
      </div>
    </div>

    <div class="flex items-center gap-4 bg-slate-50 px-4 py-1.5 rounded-lg border border-slate-200 shadow-sm">

      <div class="flex flex-col items-center">
        <div v-if="isMatch" class="flex gap-1 mb-1" title="Marcas do Oponente">
          <div
            v-for="i in 4"
            :key="`op-mark-${i}`"
            class="w-2 h-2 rounded-full border border-slate-400"
            :class="i <= opponentMarks ? 'bg-slate-600' : 'bg-transparent'"
          ></div>
        </div>

        <span class="text-[10px] uppercase font-bold text-slate-400 leading-none mb-0.5">Oponente</span>
        <span class="text-xl font-mono font-black text-slate-600 leading-none">{{ opponentScore }}</span>
      </div>

      <span class="text-slate-300 font-bold text-xs">VS</span>

      <div class="flex flex-col items-center">
        <div v-if="isMatch" class="flex gap-1 mb-1" title="As tuas Marcas">
          <div
            v-for="i in 4"
            :key="`my-mark-${i}`"
            class="w-2 h-2 rounded-full border border-green-600"
            :class="i <= myMarks ? 'bg-green-600' : 'bg-transparent'"
          ></div>
        </div>

        <span class="text-[10px] uppercase font-bold text-green-700/70 leading-none mb-0.5">Tu</span>
        <span class="text-xl font-mono font-black text-green-600 leading-none">{{ myScore }}</span>
      </div>

    </div>

  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  // Pontos do Jogo Atual (0-120)
  myScore: { type: Number, default: 0 },
  opponentScore: { type: Number, default: 0 },

  // Marcas da Partida (0-4)
  myMarks: { type: Number, default: 0 },
  opponentMarks: { type: Number, default: 0 },

  // Estado
  trumpSuit: { type: String, default: '' },
  isMatch: { type: Boolean, default: false }
})

const isRedSuit = computed(() => ['Copas', 'Ouros', 'Hearts', 'Diamonds'].includes(props.trumpSuit))

const suitIcon = computed(() => {
  const icons = {
    'Copas': '♥', 'Hearts': '♥',
    'Ouros': '♦', 'Diamonds': '♦',
    'Espadas': '♠', 'Spades': '♠',
    'Paus': '♣', 'Clubs': '♣'
  }
  return icons[props.trumpSuit] || '?'
})
</script>
