import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * NF5: Sistema de notificações global para feedback imediato ao utilizador.
 * Utilizado para reportar ganhos de moedas (G2), erros de jogo (G3) e ações administrativas (G5).
 */
export const useToastStore = defineStore('toast', () => {

  // Lista reativa de notificações ativas
  const toasts = ref([])

  // Contador interno para garantir chaves únicas em listas V-for
  let idCounter = 0

  // --- AÇÕES PRINCIPAIS ---

  /**
   * Adiciona uma notificação à pilha.
   * @param {Object} options - { title, message, type, duration }
   */
  const add = ({ title, message, type = 'info', duration = 5000 }) => {
    const id = idCounter++

    const toast = {
      id,
      title,
      message,
      type, // 'success', 'error', 'info', 'warning'
      duration
    }

    // Adiciona ao início da lista para que as mais recentes apareçam no topo ou base
    toasts.value.push(toast)

    // NF5: Auto-limpeza para não poluir a interface (Regra de 5 segundos por defeito)
    if (duration > 0) {
      setTimeout(() => {
        remove(id)
      }, duration)
    }
  }

  const remove = (id) => {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  // --- ATALHOS SEMÂNTICOS (Shorthands) ---

  // G2/G3: Ex: "Ganhou 10 moedas!" ou "O jogo começou!"
  const showSuccess = (message, title = 'Sucesso') => {
    add({ title, message, type: 'success' })
  }

  // G3: Ex: "Não é o seu turno" ou "Saldo insuficiente"
  const showError = (message, title = 'Erro') => {
    add({ title, message, type: 'error' })
  }

  // G3/G5: Ex: "O administrador enviou uma mensagem" ou "Nova proposta de aposta"
  const showInfo = (message, title = 'Informação') => {
    add({ title, message, type: 'info' })
  }

  // G5: Ex: "A sua conta será suspensa em 5 minutos"
  const showWarning = (message, title = 'Aviso') => {
    add({ title, message, type: 'warning', duration: 7000 })
  }

  return {
    toasts,
    add,
    remove,
    showSuccess,
    showError,
    showInfo,
    showWarning
  }
})
