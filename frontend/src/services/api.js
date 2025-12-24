import { defineStore } from 'pinia'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'

export const useAPIStore = defineStore('api', {
  state: () => ({
    // Instância Axios configurada centralmente
    axiosInstance: axios.create({
      baseURL: 'http://localhost:8000/api', // Ajusta se usares .env: import.meta.env.VITE_API_URL
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    }),
    isLoading: false
  }),

  actions: {
    // Helper interno para injetar o token antes de cada pedido
    _setupHeaders() {
      const authStore = useAuthStore()
      if (authStore.token) {
        this.axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${authStore.token}`
      } else {
        delete this.axiosInstance.defaults.headers.common['Authorization']
      }
    },

    // --- MÉTODOS HTTP ---

    async get(endpoint, config = {}) {
      this._setupHeaders()
      this.isLoading = true
      try {
        return await this.axiosInstance.get(endpoint, config)
      } finally {
        this.isLoading = false
      }
    },

    async post(endpoint, data, config = {}) {
      this._setupHeaders()
      this.isLoading = true
      try {
        return await this.axiosInstance.post(endpoint, data, config)
      } finally {
        this.isLoading = false
      }
    },

    async put(endpoint, data, config = {}) {
      this._setupHeaders()
      this.isLoading = true
      try {
        return await this.axiosInstance.put(endpoint, data, config)
      } finally {
        this.isLoading = false
      }
    },

    async patch(endpoint, data, config = {}) {
      this._setupHeaders()
      this.isLoading = true
      try {
        return await this.axiosInstance.patch(endpoint, data, config)
      } finally {
        this.isLoading = false
      }
    },

    async delete(endpoint, config = {}) {
      this._setupHeaders()
      this.isLoading = true
      try {
        return await this.axiosInstance.delete(endpoint, config)
      } finally {
        this.isLoading = false
      }
    }
  }
})
