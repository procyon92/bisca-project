<template>
  <div class="flex flex-col items-center w-full select-none">
    <div
      class="flex items-center gap-2 px-3 py-1 rounded-full border shadow-sm transition-all duration-300 mb-2"
      :class="statusClasses"
    >
      <span class="relative flex h-2 w-2">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" :class="dotColor"></span>
        <span class="relative inline-flex rounded-full h-2 w-2" :class="dotBaseColor"></span>
      </span>
      <span class="text-[10px] font-black tracking-widest whitespace-nowrap uppercase">
        {{ statusText }}
      </span>
    </div>

    <div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden relative shadow-inner">
      <div
        class="h-full transition-all duration-200 ease-linear absolute left-0 top-0"
        :class="barColor"
        :style="{ width: `${percentage}%` }"
      ></div>
    </div>

    <div class="h-4 mt-1 flex items-center justify-center">
      <span v-if="timeLeft <= 5 && timeLeft > 0" class="text-[10px] font-black text-red-500 animate-pulse uppercase tracking-tighter">
        ⚠️ Atenção: {{ timeLeft }}s restantes!
      </span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'

const props = defineProps({
  turnDeadline: {
    type: Number, // Timestamp absoluto vindo do servidor
    default: null
  },
  isMyTurn: Boolean,
  opponentName: {
    type: String,
    default: 'Oponente'
  }
})

// --- ESTADO ---
const timeLeft = ref(20)      // Tempo em segundos (para o texto)
const exactTimeLeft = ref(20) // Tempo exato em ms (para a barra suave)
const maxTime = 20            // Regra oficial: 20 segundos
let timerInterval = null

// --- COMPUTED ---

// Cores e Texto do Badge superior
const statusClasses = computed(() => props.isMyTurn
  ? 'bg-green-50 text-green-700 border-green-200 ring-1 ring-green-100'
  : 'bg-orange-50 text-orange-700 border-orange-200'
)

const dotColor = computed(() => props.isMyTurn ? 'bg-green-400' : 'bg-orange-400')
const dotBaseColor = computed(() => props.isMyTurn ? 'bg-green-500' : 'bg-orange-500')
const statusText = computed(() => props.isMyTurn ? 'Teu Turno' : `Vez de ${props.opponentName}`)

// Lógica da Barra
const percentage = computed(() => {
  // Calculamos a percentagem com base nos milissegundos para ser suave
  const pct = (exactTimeLeft.value / maxTime) * 100
  return Math.max(0, Math.min(100, pct))
})

const barColor = computed(() => {
  if (timeLeft.value <= 5) return 'bg-red-500' // Crítico
  if (timeLeft.value <= 10) return 'bg-yellow-500' // Aviso
  return props.isMyTurn ? 'bg-green-500' : 'bg-indigo-400' // Normal (Verde se for meu, Roxo se for dele)
})

// --- LÓGICA DE CONTROLO ---

const stopTimer = () => {
  if (timerInterval) {
    clearInterval(timerInterval)
    timerInterval = null
  }
}

const startVisualTimer = (deadline) => {
  stopTimer()

  const update = () => {
    const now = Date.now()
    const remainingMs = deadline - now

    // Atualiza segundos (inteiro) para o texto
    timeLeft.value = Math.max(0, Math.ceil(remainingMs / 1000))

    // Atualiza milissegundos (float) para a barra suave (converte ms para segundos com precisão)
    exactTimeLeft.value = Math.max(0, remainingMs / 1000)

    if (remainingMs <= 0) {
      stopTimer()
      timeLeft.value = 0
      exactTimeLeft.value = 0
    }
  }

  // Executa imediatamente para não haver delay visual
  update()

  // Atualiza a cada 100ms (10fps) para a barra parecer fluida sem sobrecarregar o browser
  timerInterval = setInterval(update, 100)
}

// --- WATCHERS ---

watch(() => props.turnDeadline, (newDeadline) => {
  if (newDeadline && newDeadline > Date.now()) {
    startVisualTimer(newDeadline)
  } else {
    // Se não há deadline, assumimos que o timer está parado ou resetado
    stopTimer()
    timeLeft.value = maxTime
    exactTimeLeft.value = maxTime
  }
}, { immediate: true })

onUnmounted(() => {
  stopTimer()
})
</script>
