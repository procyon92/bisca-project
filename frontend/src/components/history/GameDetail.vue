<template>
  <Transition name="fade">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
      @click.self="close"
    >
      <div class="w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden transform transition-all animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">

        <div class="bg-slate-50 border-b border-slate-100 p-6 flex items-center justify-between">
          <div>
            <h3 class="text-xl font-bold text-slate-900 flex items-center gap-2">
              <span>📋</span> Detalhes do Jogo #{{ game.id }}
            </h3>
            <p class="text-sm text-slate-500 mt-1">
              Realizado em {{ formatDate(game.ended_at) }}
            </p>
          </div>

          <button
            @click="close"
            class="p-2 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <div class="p-6 overflow-y-auto">

          <div
            class="flex items-center justify-center p-4 rounded-lg mb-8 border-2 border-dashed"
            :class="isWinner ? 'bg-green-50 border-green-200 text-green-700' : (game.is_draw ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-red-50 border-red-200 text-red-700')"
          >
            <span class="text-2xl font-black uppercase tracking-widest">
              {{ resultText }}
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-8 items-center mb-8">

            <div class="flex flex-col items-center text-center">
              <div class="relative mb-3">
                <img
                  :src="getAvatarUrl(game.player1)"
                  class="w-20 h-20 rounded-full object-cover border-4"
                  :class="game.winner_user_id === game.player1_user_id ? 'border-yellow-400 shadow-lg' : 'border-slate-100'"
                />
                <span v-if="game.winner_user_id === game.player1_user_id" class="absolute -top-2 -right-2 text-2xl">👑</span>
              </div>
              <span class="font-bold text-lg text-slate-800">{{ game.player1?.nickname || 'Desconhecido' }}</span>
              <span v-if="game.player1_user_id === currentUserId" class="text-xs font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-500 mt-1">TU</span>
            </div>

            <div class="flex flex-col items-center gap-2">
              <span class="text-xs font-bold text-slate-400 uppercase tracking-widest">Pontuação Final</span>

              <div class="flex items-center gap-4 text-3xl font-mono font-black text-slate-800">
                <span>{{ game.player1_points }}</span>
                <span class="text-slate-300 text-xl">x</span>
                <span>{{ game.player2_points }}</span>
              </div>

              <div v-if="game.match_id" class="flex items-center gap-3 mt-2 bg-slate-100 px-3 py-1 rounded-full text-xs font-bold text-slate-600">
                <span>Marcas:</span>
                <div class="flex gap-2">
                  <span>{{ game.player1_marks || 0 }}</span>
                  <span class="text-slate-300">|</span>
                  <span>{{ game.player2_marks || 0 }}</span>
                </div>
              </div>
            </div>

            <div class="flex flex-col items-center text-center">
              <div class="relative mb-3">
                <img
                  :src="getAvatarUrl(game.player2)"
                  class="w-20 h-20 rounded-full object-cover border-4"
                  :class="game.winner_user_id === game.player2_user_id ? 'border-yellow-400 shadow-lg' : 'border-slate-100'"
                />
                <span v-if="game.winner_user_id === game.player2_user_id" class="absolute -top-2 -right-2 text-2xl">👑</span>
              </div>
              <span class="font-bold text-lg text-slate-800">{{ game.player2?.nickname || 'Desconhecido' }}</span>
              <span v-if="game.player2_user_id === currentUserId" class="text-xs font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-500 mt-1">TU</span>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-lg border border-slate-100">
            <div>
              <span class="block text-slate-400 text-xs uppercase font-bold mb-1">Tipo de Jogo</span>
              <span class="font-medium text-slate-700">Bisca de {{ game.type }}</span>
            </div>
            <div>
              <span class="block text-slate-400 text-xs uppercase font-bold mb-1">Duração</span>
              <span class="font-medium text-slate-700">{{ formatDuration(game.total_time) }}</span>
            </div>
            <div>
              <span class="block text-slate-400 text-xs uppercase font-bold mb-1">Status</span>
              <span class="font-medium text-slate-700 capitalize">{{ game.status }}</span>
            </div>
            <div>
              <span class="block text-slate-400 text-xs uppercase font-bold mb-1">Contexto</span>
              <span v-if="game.match_id" class="text-indigo-600 font-bold">Parte de uma Partida</span>
              <span v-else class="text-slate-600">Jogo Isolado</span>
            </div>
          </div>

        </div>

        <div class="bg-slate-50 p-4 border-t border-slate-100 flex justify-end">
          <button
            @click="close"
            class="px-4 py-2 bg-white border border-slate-300 text-slate-700 font-bold rounded-lg hover:bg-slate-100 transition-colors text-sm"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false
  },
  game: {
    type: Object,
    required: true
  },
  currentUserId: {
    type: Number,
    required: true
  }
})

const emit = defineEmits(['close'])

const close = () => {
  emit('close')
}

// COMPUTED
const isWinner = computed(() => props.game.winner_user_id === props.currentUserId)

const resultText = computed(() => {
  if (props.game.is_draw) return 'Empate'
  if (props.game.status === 'Interrupted') return 'Interrompido'
  return isWinner.value ? 'Vitória!' : 'Derrota'
})

// HELPERS
const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('pt-PT', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatDuration = (seconds) => {
  if (!seconds) return '-'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}m ${s}s`
}

const getAvatarUrl = (user) => {
  if (user && user.photo_avatar_filename) {
    return `http://localhost:8000/storage/photos/${user.photo_avatar_filename}`
  }
  const name = user?.nickname || 'User'
  return `https://ui-avatars.com/api/?name=${name}&background=random`
}
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
