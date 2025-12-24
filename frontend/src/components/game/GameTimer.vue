<template>
  <div class="flex flex-col items-center w-full">
    <div
      class="flex items-center gap-2 px-3 py-1 rounded-full border shadow-sm transition-all duration-300 mb-1"
      :class="isMyTurn ? 'bg-green-50 text-green-700 border-green-200 ring-1 ring-green-100' : 'bg-orange-50 text-orange-700 border-orange-200'"
    >
      <span class="relative flex h-2 w-2">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" :class="isMyTurn ? 'bg-green-400' : 'bg-orange-400'"></span>
        <span class="relative inline-flex rounded-full h-2 w-2" :class="isMyTurn ? 'bg-green-500' : 'bg-orange-500'"></span>
      </span>
      <span class="text-xs font-bold tracking-wide whitespace-nowrap uppercase">
        {{ isMyTurn ? 'Tua Vez' : `Vez de ${opponentName}` }}
      </span>
    </div>

    <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden relative">
      <div
        class="h-full transition-all duration-1000 ease-linear absolute left-0 top-0"
        :class="barColor"
        :style="{ width: `${percentage}%` }"
      ></div>
    </div>

    <span v-if="timeLeft <= 5" class="text-[10px] font-bold text-red-500 animate-pulse mt-0.5">
      {{ timeLeft }}s
    </span>
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'

const props = defineProps({
  turnDeadline: {
    type: Number, // Timestamp (ms) from server when turn ends
    default: null
  },
  isMyTurn: Boolean,
  opponentName: {
    type: String,
    default: 'Oponente'
  }
})

const timeLeft = ref(20)
const maxTime = 20 // Rule: 20 seconds
let timerInterval = null

const percentage = computed(() => {
  const pct = (timeLeft.value / maxTime) * 100
  return Math.max(0, Math.min(100, pct))
})

const barColor = computed(() => {
  if (timeLeft.value <= 5) return 'bg-red-500'
  if (timeLeft.value <= 10) return 'bg-yellow-500'
  return 'bg-blue-500'
})

// Monitor updates from server regarding turn deadline
watch(() => props.turnDeadline, (newDeadline) => {
  if (newDeadline) {
    startVisualTimer(newDeadline)
  } else {
    stopTimer()
    timeLeft.value = 20 // Reset if no deadline (e.g. game ended or not started)
  }
}, { immediate: true })

const startVisualTimer = (deadline) => {
  stopTimer()

  const update = () => {
    const now = Date.now()
    // Server timestamp might be slightly off due to network, but we use it as source of truth
    const remainingMs = deadline - now
    const remainingSec = Math.ceil(remainingMs / 1000)

    timeLeft.value = Math.max(0, remainingSec)

    // If time runs out visually, stop checking. Server will enforce the actual timeout event.
    if (remainingSec <= 0) {
      stopTimer()
    }
  }

  update() // Run immediately
  timerInterval = setInterval(update, 1000)
}

const stopTimer = () => {
  if (timerInterval) {
    clearInterval(timerInterval)
    timerInterval = null
  }
}

onUnmounted(() => {
  stopTimer()
})
</script>
