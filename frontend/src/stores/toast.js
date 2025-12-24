import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useToastStore = defineStore('toast', () => {

  // Lista de notificações ativas
  const toasts = ref([])

  // Contador para gerar IDs únicos simples
  let idCounter = 0

  // --- AÇÕES ---

  /**
   * Adiciona uma notificação genérica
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

    toasts.value.push(toast)

    // Remover automaticamente após o tempo definido
    if (duration > 0) {
      setTimeout(() => {
        remove(id)
      }, duration)
    }
  }

  const remove = (id) => {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  // --- HELPERS (Atalhos) ---

  const showSuccess = (message, title = 'Sucesso') => {
    add({ title, message, type: 'success' })
  }

  const showError = (message, title = 'Erro') => {
    add({ title, message, type: 'error' })
  }

  const showInfo = (message, title = 'Informação') => {
    add({ title, message, type: 'info' })
  }

  const showWarning = (message, title = 'Aviso') => {
    add({ title, message, type: 'warning', duration: 6000 })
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
