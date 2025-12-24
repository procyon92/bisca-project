import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'
import socketService from '@/services/socket' // Importar o serviço, não uma store

export const useAuthStore = defineStore('auth', () => {

  const API_URL = 'http://localhost:8000/api'

  // --- ESTADO ---
  // Tenta recuperar do localStorage ao iniciar
  const user = ref(localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null)
  const token = ref(localStorage.getItem('token') || null)

  // --- GETTERS ---
  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.type === 'A')
  const userPhoto = computed(() => {
    if (user.value?.photo_avatar_filename) {
      return `http://localhost:8000/storage/photos/${user.value.photo_avatar_filename}`
    }
    return null
  })

  // --- AÇÕES ---

  // 1. LOGIN
  async function login(credentials) {
    try {
      // Usamos axios direto aqui para evitar dependência circular com apiStore
      const response = await axios.post(`${API_URL}/login`, credentials)

      const accessToken = response.data.access_token
      const userData = response.data.user

      // Atualizar Estado
      token.value = accessToken
      user.value = userData

      // Persistir
      localStorage.setItem('token', accessToken)
      localStorage.setItem('user', JSON.stringify(userData))

      // Configurar Header Global do Axios para pedidos futuros
      axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`

      // Ligar Socket
      socketService.init()

      return true
    } catch (error) {
      console.error('Erro no Login:', error)
      throw error
    }
  }

  // 2. LOGOUT
  async function logout() {
    try {
      if (token.value) {
        // Tentar avisar o servidor, mas limpar localmente mesmo que falhe
        await axios.post(`${API_URL}/logout`, {}, {
          headers: { Authorization: `Bearer ${token.value}` }
        })
      }
    } catch (error) {
      console.warn('Erro ao fazer logout na API (token pode já estar inválido)', error)
    } finally {
      // Limpar tudo localmente
      token.value = null
      user.value = null

      localStorage.removeItem('token')
      localStorage.removeItem('user')

      delete axios.defaults.headers.common['Authorization']

      // Desligar Socket
      socketService.disconnect()
    }
  }

  // 3. CHECK AUTH (Restaurar Sessão)
  async function checkAuth() {
    if (!token.value) return

    try {
      // Configurar header temporariamente para este pedido
      const response = await axios.get(`${API_URL}/users/me`, {
        headers: { Authorization: `Bearer ${token.value}` }
      })

      // Atualizar dados com a versão fresca do servidor
      user.value = response.data.data || response.data
      localStorage.setItem('user', JSON.stringify(user.value))

      // Garantir que o socket está ligado
      socketService.init()

    } catch (error) {
      // Se der 401 (Unauthorized), o token expirou
      if (error.response && error.response.status === 401) {
        console.warn('Sessão expirada. A fazer logout...')
        await logout()
        // O router guard encarrega-se de redirecionar para o login
      }
    }
  }

  // 4. ATUALIZAR MOEDAS/DADOS (Sem login completo)
  // Útil após compras ou fim de jogo
  async function refreshUser() {
    if (!token.value) return
    try {
      const response = await axios.get(`${API_URL}/users/me`, {
         headers: { Authorization: `Bearer ${token.value}` }
      })
      user.value = response.data.data || response.data
      localStorage.setItem('user', JSON.stringify(user.value))
    } catch (error) {
      console.error('Erro ao atualizar dados do utilizador:', error)
    }
  }

  return {
    user,
    token,
    isLoggedIn,
    isAdmin,
    userPhoto,
    login,
    logout,
    checkAuth,
    refreshUser
  }
})
