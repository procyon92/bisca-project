import { defineStore } from 'pinia'
import { ref } from 'vue'
import axios from 'axios'

export const useHistoryStore = defineStore('history', () => {
  
  // --- ESTADO (Dados que a aplicação vai guardar) ---
  const playerHistory = ref([])       // G4: Histórico do jogador
  const adminHistory = ref([])        // G5: Histórico global (Admin)
  const globalLeaderboard = ref([])   // G4: Leaderboard público
  const personalStats = ref(null)     // G4: Estatísticas do Dashboard (Wins, Capotes...)
  const currentGame = ref(null)       // G4: Detalhes de um jogo específico
  
  const isLoading = ref(false)
  const error = ref(null)

  // --- AÇÕES (Pedidos à API) ---

  // 1. Carregar Histórico Pessoal
  async function fetchPlayerHistory() {
    isLoading.value = true
    error.value = null
    try {
      const response = await axios.get('http://localhost:8000/api/games/history')
      playerHistory.value = response.data
    } catch (err) {
      console.error('Erro ao carregar histórico:', err)
      error.value = 'Não foi possível carregar o teu histórico.'
    } finally {
      isLoading.value = false
    }
  }

  // 2. Carregar Histórico Global (Apenas Admin)
  async function fetchAdminHistory() {
    isLoading.value = true
    error.value = null
    try {
      const response = await axios.get('http://localhost:8000/api/admin/games/history')
      adminHistory.value = response.data
    } catch (err) {
      console.error('Erro admin history:', err)
      error.value = 'Acesso negado ou erro no servidor.'
    } finally {
      isLoading.value = false
    }
  }

  // 3. Carregar Leaderboard Global
  async function fetchGlobalLeaderboard() {
    isLoading.value = true
    try {
      const response = await axios.get('http://localhost:8000/api/leaderboard/global')
      globalLeaderboard.value = response.data
    } catch (err) {
      console.error('Erro leaderboard:', err)
    } finally {
      isLoading.value = false
    }
  }

  // 4. Carregar Estatísticas Pessoais (Dashboard)
  async function fetchPersonalStats() {
    try {
      const response = await axios.get('http://localhost:8000/api/statistics/personal')
      personalStats.value = response.data
    } catch (err) {
      console.error('Erro stats:', err)
    }
  }

  // 5. Carregar Detalhes de UM Jogo
  async function fetchGameDetails(gameId) {
    isLoading.value = true
    currentGame.value = null
    error.value = null
    try {
      const response = await axios.get(`http://localhost:8000/api/games/${gameId}`)
      currentGame.value = response.data
    } catch (err) {
      console.error('Erro detalhe jogo:', err)
      error.value = 'Não tens permissão para ver este jogo ou ele não existe.'
    } finally {
      isLoading.value = false
    }
  }

  // --- UTILITÁRIOS ---
  // Formata datas para 'DD/MM/YYYY HH:mm'
  function formatDate(dateString) {
    if (!dateString) return '--'
    return new Date(dateString).toLocaleString('pt-PT', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  }

  // Formata duração (segundos -> MM:SS)
  function formatDuration(seconds) {
    if (!seconds) return '00:00'
    const m = Math.floor(seconds / 60).toString().padStart(2, '0')
    const s = Math.round(seconds % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  return {
    // State
    playerHistory,
    adminHistory,
    globalLeaderboard,
    personalStats,
    currentGame,
    isLoading,
    error,
    // Actions
    fetchPlayerHistory,
    fetchAdminHistory,
    fetchGlobalLeaderboard,
    fetchPersonalStats,
    fetchGameDetails,
    // Helpers
    formatDate,
    formatDuration
  }
})