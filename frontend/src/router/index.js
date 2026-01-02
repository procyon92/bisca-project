import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// Layouts
import AppLayout from '@/layouts/AppLayout.vue'
import GuestLayout from '@/layouts/GuestLayout.vue'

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

// Componentes de Histórico (Reutilizáveis)
import GameHistory from '@/components/history/GameHistory.vue'
import TransactionLog from '@/components/history/TransactionLog.vue'

const routes = [
  // Grupo 1: Autenticação (GuestLayout)
  {
    path: '/auth',
    component: GuestLayout,
    children: [
      {
        path: 'login',
        name: 'login',
        component: LoginView,
        meta: { title: 'Entrar', guestOnly: true },
      },
      {
        path: 'register',
        name: 'register',
        component: RegisterView,
        meta: { title: 'Registar', guestOnly: true },
      },
    ],
  },

  // Grupo 2: Aplicação (AppLayout)
  {
    path: '/',
    component: AppLayout,
    children: [
      { path: '', name: 'home', component: HomeView, meta: { title: 'Início' } },
      {
        path: 'leaderboard',
        name: 'leaderboard',
        component: LeaderboardView,
        meta: { title: 'Top Jogadores' },
      },
      { path: 'game', name: 'game', component: GameView, meta: { title: 'Mesa de Jogo' } },

      // Rotas Protegidas - Jogador
      {
        path: 'lobby',
        name: 'lobby',
        component: LobbyView,
        meta: { title: 'Lobby', requiresAuth: true },
      },
      {
        path: 'profile',
        name: 'profile',
        component: ProfileView,
        meta: { title: 'Perfil', requiresAuth: true },
      },
      {
        path: 'store',
        name: 'store',
        component: StoreView,
        meta: { title: 'Loja', requiresAuth: true },
      },

      // G4: Histórico (O componente GameHistory adapta-se via props ou lógica interna)
      {
        path: 'history/games',
        name: 'history-games',
        component: GameHistory,
        meta: { title: 'Meus Jogos', requiresAuth: true },
      },
      {
        path: 'history/wallet',
        name: 'history-wallet',
        component: TransactionLog,
        meta: { title: 'Movimentos', requiresAuth: true },
      },

      // G5: Administração (Filtro por tipo 'A')
      {
        path: 'admin',
        name: 'admin',
        component: AdminView,
        meta: { title: 'Painel Admin', requiresAuth: true, requiresAdmin: true },
      },
      {
        path: 'admin/history/games',
        name: 'admin-history-games',
        component: GameHistory,
        props: { isAdminMode: true }, // Reutilização do componente de histórico
        meta: { title: 'Auditoria de Jogos', requiresAuth: true, requiresAdmin: true },
      },
      {
        path: 'admin/history/wallet',
        name: 'admin-history-wallet',
        component: TransactionLog,
        props: { isAdminMode: true },
        meta: { title: 'Auditoria Financeira', requiresAuth: true, requiresAdmin: true },
      },
    ],
  },

  // Redirecionamentos e 404
  { path: '/login', redirect: { name: 'login' } },
  { path: '/register', redirect: { name: 'register' } },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    redirect: { name: 'home' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

/**
 * Navigation Guards - Implementação de Segurança e UX
 */
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  // SEO: Título da Página
  document.title = to.meta.title ? `${to.meta.title} | Bisca DAD` : 'Bisca DAD'

  // Reidratação (NF8): Garante que o utilizador está carregado antes de validar as rotas
  if (!authStore.user && localStorage.getItem('token')) {
    try {
      await authStore.checkAuth()
    } catch (e) {
      authStore.logout() // Limpa estado e localStorage se falhar
    }
  }

  const isAuthenticated = !!authStore.user
  const isAdmin = authStore.user?.type === 'A'

  // 1. Bloqueio de Login/Register para logados
  if (isAuthenticated && to.meta.guestOnly) {
    return next({ name: 'home' })
  }

  // 2. Bloqueio de áreas protegidas para convidados
  if (to.meta.requiresAuth && !isAuthenticated) {
    return next({ name: 'login', query: { redirect: to.fullPath } })
  }

  // 3. Bloqueio de Admin (G5)
  if (to.meta.requiresAdmin && !isAdmin) {
    return next({ name: 'home' })
  }

  next()
})

export default router
