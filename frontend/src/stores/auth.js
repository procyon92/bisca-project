import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'
import { useSocketStore } from './socket'

export const useAuthStore = defineStore('auth', () => {
  // --- ESTADO ---

  // 🔥 CORREÇÃO 1: Tenta recuperar o USER do localStorage logo ao iniciar
  const user = ref(localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null)

  // Tenta recuperar o TOKEN
  const token = ref(localStorage.getItem('token'))

  // Configurar header logo no arranque se o token existir
  if (token.value) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token.value}`
  }

  // --- GETTERS ---
  const isLoggedIn = computed(() => !!token.value)
  const userName = computed(() => (user.value ? user.value.name : ''))
  const userCoins = computed(() => (user.value ? user.value.coins_balance : 0)) // Getter útil para moedas

  // --- AÇÕES ---

  // 1. Fazer Login
  async function login(credentials) {
    try {
      const response = await axios.post('http://localhost:8000/api/login', credentials)

      token.value = response.data.access_token
      user.value = response.data.user

      // 🔥 CORREÇÃO 2: Gravar TOKEN e USER no localStorage
      localStorage.setItem('token', token.value)
      localStorage.setItem('user', JSON.stringify(user.value))

      // Configurar Axios
      axios.defaults.headers.common['Authorization'] = `Bearer ${token.value}`

      // Fazer o join na socket
      const socketStore = useSocketStore()
      socketStore.emitJoin()

      return true
    } catch (error) {
      console.error('Erro no Login:', error)
      throw error
    }
  }

  // 2. Fazer Logout
  async function logout() {
    try {
      if (token.value) {
        await axios.post('http://localhost:8000/api/logout')
      }
    } catch (error) {
      console.error('Erro ao fazer logout na API', error)
    } finally {
      // 🔥 CORREÇÃO 3: Limpar tudo do localStorage
      token.value = null
      user.value = null
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      delete axios.defaults.headers.common['Authorization']

      // Desligar socket se necessário (opcional)
      // const socketStore = useSocketStore()
      // socketStore.socket.disconnect()
    }
  }

  // 3. Restaurar Sessão / Verificar Token
  async function checkAuth() {
    if (token.value) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token.value}`
      try {
        const response = await axios.get('http://localhost:8000/api/users/me')
        user.value = response.data.data || response.data

        // Atualizar o localStorage com dados frescos
        localStorage.setItem('user', JSON.stringify(user.value))

        // Se já estiver logado, garante que está ligado ao socket
        const socketStore = useSocketStore()
        if (!socketStore.joined) {
          socketStore.emitJoin()
        }
      } catch (error) {
        // Se der erro (ex: 401 Unauthorized), faz logout
        console.warn('Sessão expirada ou inválida')
        logout()
      }
    }
  }

  // 4. Atualizar Dados do Utilizador (Moedas/Pontos) sem fazer login de novo
  async function refreshUser() {
    if (!token.value) return
    try {
      const response = await axios.get('http://localhost:8000/api/users/me')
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
    userName,
    userCoins,
    login,
    logout,
    checkAuth,
    refreshUser,
  }
})
