import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// Layout (Agora só usamos um principal)
import AppLayout from '@/layouts/AppLayout.vue'

// Vistas
import HomeView from '@/views/HomeView.vue'
import LoginView from '@/views/LoginView.vue'
import RegisterView from '@/views/RegisterView.vue'
import LobbyView from '@/views/LobbyView.vue'
import GameView from '@/views/GameView.vue'
import ProfileView from '@/views/ProfileView.vue'
import StoreView from '@/views/StoreView.vue'
import LeaderboardView from '@/views/LeaderboardView.vue'
import AdminView from '@/views/AdminView.vue'
import GameHistory from '@/components/history/GameHistory.vue'
import TransactionLog from '@/components/history/TransactionLog.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: AppLayout, // TUDO usa o AppLayout agora
      children: [
        // Rotas Públicas
        { path: '', name: 'home', component: HomeView, meta: { title: 'Início' } },
        { path: 'login', name: 'login', component: LoginView, meta: { title: 'Entrar' } },
        { path: 'register', name: 'register', component: RegisterView, meta: { title: 'Registar' } },
        { path: 'leaderboard', name: 'leaderboard', component: LeaderboardView, meta: { title: 'Top Jogadores' } },

        // Rotas Protegidas (Lobby, Loja, Perfil)
        { path: 'lobby', name: 'lobby', component: LobbyView, meta: { title: 'Lobby', requiresAuth: true } },
        { path: 'store', name: 'store', component: StoreView, meta: { title: 'Loja', requiresAuth: true } },
        { path: 'profile', name: 'profile', component: ProfileView, meta: { title: 'Perfil', requiresAuth: true } },
        { path: 'history/games', name: 'history-games', component: GameHistory, meta: { title: 'Histórico', requiresAuth: true } },
        { path: 'history/wallet', name: 'history-wallet', component: TransactionLog, meta: { title: 'Carteira', requiresAuth: true } },

        // Rota de Jogo (Híbrida: Singleplayer=Público, Multiplayer=Auth)
        { path: 'game', name: 'game', component: GameView, meta: { title: 'Mesa de Jogo' } },

        // Admin
        { path: 'admin', name: 'admin', component: AdminView, meta: { title: 'Admin', requiresAuth: true, requiresAdmin: true } },
      ]
    },
    // Redirecionamentos
    { path: '/game/multiplayer', redirect: '/game' },
  ]
})

// Guards (Mantém-se igual)
router.beforeEach(async (to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} | Bisca DAD` : 'Bisca DAD'
  const authStore = useAuthStore()

  if (!authStore.user && localStorage.getItem('token')) {
      await authStore.checkAuth()
  }

  if (to.meta.requiresAuth && !authStore.user) {
    return next({ name: 'login', query: { redirect: to.fullPath } })
  }

  if (to.meta.requiresAdmin && authStore.user?.type !== 'A') {
    return next({ name: 'home' })
  }

  // Opcional: Impedir user logado de ir para Login (se quiseres)
  // if ((to.name === 'login' || to.name === 'register') && authStore.user) {
  //   return next({ name: 'home' })
  // }

  next()
})

export default router
