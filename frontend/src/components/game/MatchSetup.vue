<template>
  <div class="flex items-center justify-center w-full h-full bg-slate-100/90 backdrop-blur-sm absolute inset-0 z-50 p-4">

    <Card class="w-full max-w-md shadow-2xl border-t-4 border-t-indigo-600 animate-in zoom-in-95 duration-300">

      <CardHeader class="text-center space-y-2">
        <div class="mx-auto bg-indigo-100 w-16 h-16 rounded-full flex items-center justify-center mb-2">
          <span class="text-3xl">🤝</span>
        </div>
        <CardTitle class="text-2xl font-bold text-slate-900">Configurar Partida</CardTitle>
        <CardDescription>
          Aposta atual para vencer as 4 marcas.
        </CardDescription>
      </CardHeader>

      <CardContent class="space-y-6">

        <div class="flex flex-col items-center justify-center py-4 bg-slate-50 rounded-xl border border-slate-200">
          <span class="text-sm font-bold text-slate-500 uppercase tracking-widest">Aposta Atual</span>
          <div class="flex items-baseline gap-2">
            <span class="text-5xl font-black text-indigo-700 font-mono">{{ currentStake }}</span>
            <span class="text-2xl">💰</span>
          </div>
          <p class="text-xs text-slate-400 mt-2">Mínimo: 3 | Máximo: 100</p>
        </div>

        <div v-if="feedbackMessage"
          class="p-3 rounded-md text-sm font-bold text-center"
          :class="feedbackType === 'error' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600 animate-pulse'"
        >
          {{ feedbackMessage }}
        </div>

        <div v-if="incomingProposal" class="space-y-3">
          <p class="text-center text-slate-700 font-medium">
            O {{ opponentName }} propõe subir a aposta para <span class="font-bold text-indigo-700">{{ incomingProposal }} moedas</span>.
          </p>
          <div class="flex gap-3">
            <Button variant="outline" class="flex-1 border-red-200 text-red-600 hover:bg-red-50" @click="$emit('reject-proposal')">
              Recusar
            </Button>
            <Button class="flex-1 bg-green-600 hover:bg-green-700 text-white" @click="$emit('accept-proposal', incomingProposal)">
              Aceitar
            </Button>
          </div>
        </div>

        <div v-else-if="!isReady && !waitingForOpponent" class="space-y-4">

          <div v-if="!isProposing" class="flex gap-3">
            <Button variant="outline" class="flex-1" @click="isProposing = true" :disabled="currentStake >= 100">
              Aumentar Aposta
            </Button>
            <Button class="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white" @click="confirmReady">
              Pronto para Jogar
            </Button>
          </div>

          <div v-else class="space-y-3 bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <label class="text-sm font-bold text-slate-700 block">Nova Aposta (Máx: 100)</label>

            <div class="flex gap-2">
              <Input
                type="number"
                v-model="newStakeValue"
                :min="currentStake + 1"
                max="100"
                class="text-center font-mono font-bold text-lg"
              />
              <Button variant="ghost" @click="isProposing = false">Cancelar</Button>
            </div>

            <p v-if="newStakeValue > userBalance" class="text-xs text-red-500 font-bold">
              Saldo insuficiente (Tens {{ userBalance }} 💰)
            </p>

            <Button
              class="w-full"
              :disabled="!isValidProposal"
              @click="handlePropose"
            >
              Propor {{ newStakeValue }} 💰
            </Button>
          </div>
        </div>

        <div v-else class="text-center py-4">
          <div class="animate-spin h-8 w-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full mx-auto mb-3"></div>
          <p class="text-slate-500 font-medium animate-pulse">
            {{ waitingMessage }}
          </p>
        </div>

      </CardContent>
    </Card>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

const props = defineProps({
  currentStake: { type: Number, default: 3 }, // Min stake 3 [cite: 55]
  userBalance: { type: Number, required: true },
  opponentName: { type: String, default: 'Oponente' },
  incomingProposal: { type: Number, default: null }, // Se != null, mostra botões aceitar/recusar
  isReady: { type: Boolean, default: false } // Se o utilizador já clicou em "Pronto"
})

const emit = defineEmits(['propose-stake', 'accept-proposal', 'reject-proposal', 'ready'])

const isProposing = ref(false)
const newStakeValue = ref(props.currentStake + 1)
const waitingForOpponent = ref(false)
const feedbackMessage = ref('')
const feedbackType = ref('info')

// Validação da Proposta
const isValidProposal = computed(() => {
  const val = Number(newStakeValue.value)
  return val > props.currentStake &&
         val <= 100 && // Max 100 [cite: 56]
         val <= props.userBalance // Não pode apostar o que não tem
})

const waitingMessage = computed(() => {
  if (waitingForOpponent.value && isProposing.value) return `À espera que ${props.opponentName} aceite a aposta...`
  if (props.isReady) return `À espera que ${props.opponentName} esteja pronto...`
  return 'A aguardar...'
})

// Ações
const handlePropose = () => {
  if (!isValidProposal.value) return

  emit('propose-stake', Number(newStakeValue.value))
  waitingForOpponent.value = true // Bloqueia UI até resposta
  isProposing.value = false // Fecha o input
}

const confirmReady = () => {
  emit('ready')
}

// Reset state se receber nova prop externa ou stake mudar
// (Pode ser melhorado com watchers, mas o pai controla a UI geralmente)
</script>
