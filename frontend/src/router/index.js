import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth' // <--- A LINHA QUE FALTAVA
// Importa os componentes das páginas
import HomePage from '@/pages/home/HomePage.vue'
import LoginPage from '@/pages/login/LoginPage.vue'
import AboutPage from '@/pages/about/AboutPage.vue' // A nossa página de teste
import SingleplayerGamePage from '@/pages/game/SinglePlayerGamePage.vue'
import Register from '@/pages/register/Register.vue' // Ajusta o caminho se necessário
import Profile from '@/pages/profile/Profile.vue' // <--- Importar
import MultiplayerLobbyPage from '@/pages/game/MultiplayerLobbyPage.vue'
import MultiplayerGamePage from '@/pages/game/MultiplayerGamePage.vue'
import Store from '@/pages/store/Store.vue' // <--- Importar
import History from '@/pages/history/History.vue'
import GlobalHistory from '@/pages/history/GlobalHistory.vue'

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
      path: '/about-test', // Rota para a nossa página de teste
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
    // Dentro do array routes:
    {
      path: '/register',
      name: 'register',
      component: Register,
    },
    {
      path: '/profile',
      name: 'profile',
      component: Profile,
    },
    {
      path: '/lobby',
      name: 'lobby',
      component: MultiplayerLobbyPage,
      meta: { title: 'Lobby - Bisca DAD' },
    },

    {
      path: '/game/multiplayer',
      name: 'multiplayer-game',
      component: MultiplayerGamePage,
      meta: { title: 'Jogo Online - Bisca DAD' },
    },
    {
      path: '/store',
      name: 'store',
      component: Store,
      meta: { requiresAuth: true },
    },
    {
      path: '/history',
      name: 'history',
      component: History,
      meta: { requiresAuth: true },
    },
    {
      path: '/admin/history',
      name: 'admin-history',
      component: GlobalHistory,
      meta: { requiresAuth: true }, // Podes adicionar lógica extra para verificar admin
    },
  ],
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title || 'Bisca DAD'
  next()
})
export default router
