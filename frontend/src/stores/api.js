import { defineStore } from 'pinia'
import axios from 'axios'
import { useAuthStore } from './auth'

export const useAPIStore = defineStore('api', {
  state: () => ({
    // Podes adicionar estados globais aqui se necessário (loading, errors, etc.)
  }),
  
  actions: {
    // Helper para garantir que o token está sempre atualizado antes do pedido
    _ensureToken() {
      const authStore = useAuthStore()
      if (authStore.token) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${authStore.token}`
      }
    },

    // GET
    async get(endpoint) {
      this._ensureToken()
      // Ajusta o URL base conforme a tua configuração (ex: http://localhost:8000/api/)
      return await axios.get(`http://localhost:8000/api/${endpoint}`)
    },

    // POST
    async post(endpoint, data) {
      this._ensureToken()
      return await axios.post(`http://localhost:8000/api/${endpoint}`, data)
    },

    // PUT
    async put(endpoint, data) {
      this._ensureToken()
      return await axios.put(`http://localhost:8000/api/${endpoint}`, data)
    },

    // DELETE
    async delete(endpoint) {
      this._ensureToken()
      return await axios.delete(`http://localhost:8000/api/${endpoint}`)
    }
  }
})