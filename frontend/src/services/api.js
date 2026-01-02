import { defineStore } from 'pinia'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'

/**
 * NF2: Implementação de cliente para o servidor RESTful API.
 * Centraliza a configuração do Axios para garantir consistência em todos os pedidos (NF3).
 */
export const useAPIStore = defineStore('api', {
  state: () => ({
    // NF8: Base URL configurada para o servidor da escola ou ambiente local
    axiosInstance: axios.create({
      baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    }),
    isLoading: false,
  }),

  actions: {
    /**
     * NF7: Configuração de Intercetores de Segurança.
     * Injeta automaticamente o Bearer Token em todos os pedidos e lida com erros 401.
     */
    setupInterceptors() {
      // Pedidos: Injetar Token
      this.axiosInstance.interceptors.request.use((config) => {
        const authStore = useAuthStore()
        if (authStore.token) {
          config.headers.Authorization = `Bearer ${authStore.token}`
        }
        return config
      })

      // Respostas: Lidar com expiração de sessão
      this.axiosInstance.interceptors.response.use(
        (response) => response,
        (error) => {
          const authStore = useAuthStore()

          if (error.response?.status === 401) {
            // Se o utilizador já não tem token, não precisamos de limpar nada nem mostrar erro
            if (authStore.token) {
              authStore.clearSession()
              // Opcional: Apenas mostrar toast de sessão expirada se NÃO estivermos a apagar a conta
              // toastStore.showError('Sessão expirada. Por favor, faça login novamente.')
            }
          }
          return Promise.reject(error)
        },
      )
    },

    // --- MÉTODOS HTTP WRAPPERS ---

    async get(endpoint, config = {}) {
      this.isLoading = true
      try {
        return await this.axiosInstance.get(endpoint, config)
      } finally {
        this.isLoading = false
      }
    },

    async post(endpoint, data, config = {}) {
      this.isLoading = true
      try {
        return await this.axiosInstance.post(endpoint, data, config)
      } finally {
        this.isLoading = false
      }
    },

    async put(endpoint, data, config = {}) {
      this.isLoading = true
      try {
        return await this.axiosInstance.put(endpoint, data, config)
      } finally {
        this.isLoading = false
      }
    },

    async patch(endpoint, data, config = {}) {
      this.isLoading = true
      try {
        return await this.axiosInstance.patch(endpoint, data, config)
      } finally {
        this.isLoading = false
      }
    },

    async delete(endpoint, config = {}) {
      this.isLoading = true
      try {
        return await this.axiosInstance.delete(endpoint, config)
      } finally {
        this.isLoading = false
      }
    },
  },
})
