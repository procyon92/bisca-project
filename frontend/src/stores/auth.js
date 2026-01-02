import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'
import socketService from '@/services/socket'

/**
 * G1: Gestão de autenticação, perfil e sessão.
 * G2: Monitorização do saldo de moedas em tempo real.
 */
export const useAuthStore = defineStore('auth', () => {

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

  // --- ESTADO (NF8: Persistência local) ---
  const user = ref(localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null)
  const token = ref(localStorage.getItem('token') || null)

  // --- GETTERS ---
  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.type === 'A')

  // G2: Apenas jogadores têm saldo de moedas (Administradores não jogam)
  const coins = computed(() => user.value?.coins_balance ?? 0)

  // --- AÇÕES ---

  /**
   * G1: Efetua o login e inicializa os serviços dependentes (Sockets).
   */
  async function login(credentials) {
    try {
      const response = await axios.post(`${API_URL}/login`, credentials)

      const accessToken = response.data.access_token
      const userData = response.data.user

      // Atualizar Estado e Persistir (NF7: Segurança)
      token.value = accessToken
      user.value = userData
      localStorage.setItem('token', accessToken)
      localStorage.setItem('user', JSON.stringify(userData))

      // Configurar Axios e Sockets (NF2/NF9)
      axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
      socketService.init()

      return true
    } catch (error) {
      console.error('Erro no Login:', error)
      throw error
    }
  }

  /**
   * G1: Registo de novo utilizador.
   * ADICIONADO: Corrige o erro 404 apontando para /register em vez de /users.
   */
  async function register(credentials) {
    try {
      // CORREÇÃO AQUI: Usar /register conforme definido no api.php
      const response = await axios.post(`${API_URL}/register`, credentials)

      // Se a API fizer auto-login após registo (devolver token), configuramos a sessão:
      if (response.data.access_token) {
        const accessToken = response.data.access_token
        const userData = response.data.user

        token.value = accessToken
        user.value = userData
        localStorage.setItem('token', accessToken)
        localStorage.setItem('user', JSON.stringify(userData))

        axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
        socketService.init()
      }

      return response.data
    } catch (error) {
      console.error('Erro no Registo:', error)
      throw error
    }
  }

 /**
 * NF7: Limpeza atómica da sessão.
 * Garante que Sockets e Axios param de enviar o token antigo antes da limpeza.
 */
function clearSession() {
  // 1. Parar comunicações primeiro (NF9)
  if (socketService) {
    socketService.disconnect()
  }

  // 2. Limpar headers do Axios global (NF2)
  delete axios.defaults.headers.common['Authorization']

  // 3. Limpar Estado Reativo
  token.value = null
  user.value = null

  // 4. Limpar Persistência (NF8)
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

async function logout() {
  try {
    if (token.value) {
      await axios.post(`${API_URL}/logout`, {}, {
        headers: { Authorization: `Bearer ${token.value}` }
      })
    }
  } catch (error) {
    console.warn('Token já era inválido no servidor.')
  } finally {
    clearSession()
  }
}

  /**
   * G1/G2: Verifica a validade da sessão e atualiza o perfil/moedas.
   * Deve ser chamado no router ou na inicialização do App.vue.
   */
  async function checkAuth() {
    if (!token.value) return

    try {
      const response = await axios.get(`${API_URL}/users/me`, {
        headers: { Authorization: `Bearer ${token.value}` }
      })

      user.value = response.data.data || response.data
      localStorage.setItem('user', JSON.stringify(user.value))

      // Garantir ligação ao Socket após refresh de página (NF8)
      if (isLoggedIn.value) {
        socketService.init()
      }

    } catch (error) {
      if (error.response?.status === 401) {
        await logout()
      }
    }
  }

  /**
   * G2: Atalho para atualizar apenas os dados do utilizador (Moedas/Avatar).
   * Chamado após transações de moedas ou fim de jogo.
   */
  async function refreshUser() {
    return checkAuth()
  }

  return {
    user,
    token,
    isLoggedIn,
    isAdmin,
    coins,
    login,
    register, // <--- NÃO ESQUECER DE EXPORTAR AQUI
    logout,
    checkAuth,
    refreshUser,
    clearSession
  }
})
