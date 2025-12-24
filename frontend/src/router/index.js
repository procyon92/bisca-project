import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// Importa os componentes das páginas
import HomePage from '@/pages/home/HomePage.vue'
import LoginPage from '@/pages/login/LoginPage.vue'
import AboutPage from '@/pages/about/AboutPage.vue'
import SingleplayerGamePage from '@/pages/game/SinglePlayerGamePage.vue'
import Register from '@/pages/register/Register.vue'
import Profile from '@/pages/profile/Profile.vue'
import MultiplayerLobbyPage from '@/pages/game/MultiplayerLobbyPage.vue'
import MultiplayerGamePage from '@/pages/game/MultiplayerGamePage.vue'
import Store from '@/pages/store/Store.vue'
import WalletHistory from '@/pages/history/WalletHistory.vue'
import GlobalWalletHistory from '@/pages/history/GlobalWalletHistory.vue'
import GameHistory from '@/pages/history/GameHistory.vue'
import GlobalGameHistory from '@/pages/history/GlobalGameHistory.vue'
import GlobalLeaderboard from '@/pages/leaderboard/GlobalLeaderboard.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomePage,
      meta: { title: 'Bisca DAD' },
    },
    {
      path: '/login',
      name: 'login',
      component: LoginPage,
      meta: { title: 'Bisca DAD - Login' },
    },
    {
      path: '/about-test',
      name: 'about-test',
      component: AboutPage,
      meta: { title: 'Bisca DAD - Debug' },
    },
    {
      path: '/game/singleplayer',
      name: 'singleplayer',
      component: SingleplayerGamePage,
      meta: { title: 'Bisca DAD - Jogo Singleplayer' },
    },
    {
      path: '/register',
      name: 'register',
      component: Register,
      meta: { title: 'Registo' },
    },
    {
      path: '/profile',
      name: 'profile',
      component: Profile,
      meta: { title: 'O Meu Perfil', requiresAuth: true },
    },
    {
      path: '/lobby',
      name: 'lobby',
      component: MultiplayerLobbyPage,
      meta: { title: 'Lobby - Bisca DAD', requiresAuth: true },
    },

    // 🔥 CORREÇÃO: Redirecionar o caminho antigo para o novo
    {
      path: '/game/multiplayer',
      redirect: '/game' 
    },

    // Rota Principal do Jogo
    {
      path: '/game',
      name: 'game',
      component: MultiplayerGamePage,
      meta: { title: 'Jogo Online - Bisca DAD', requiresAuth: true },
    },

    {
      path: '/store',
      name: 'store',
      component: Store,
      meta: { title: 'Loja', requiresAuth: true },
    },
    {
      path: '/GameHistory',
      name: 'GameHistory',
      component: GameHistory,
      meta: { title: 'Histórico de Jogos', requiresAuth: true }
    },
    {
      path: '/admin/GameHistory',
      name: 'admin-GameHistory',
      component: GlobalGameHistory,
      meta: { title: 'Histórico Global (Admin)', requiresAuth: true }
    },
    {
      path: '/WalletHistory',
      name: 'WalletHistory',
      component: WalletHistory,
      meta: { title: 'Histórico de Moedas', requiresAuth: true },
    },
    {
      path: '/admin/WalletHistory',
      name: 'admin-WalletHistory',
      component: GlobalWalletHistory,
      meta: { title: 'Histórico Global Moedas', requiresAuth: true },
    },
    {
      path: '/leaderboard',
      name: 'leaderboard',
      component: GlobalLeaderboard,
      meta: { title: 'Top Jogadores', requiresAuth: true }
    },
  ],
})

// Guard Global para verificar Autenticação
router.beforeEach((to, from, next) => {
  document.title = to.meta.title || 'Bisca DAD'
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.user) {
    next({ name: 'login' })
  } else {
    next()
  }
})

export default router