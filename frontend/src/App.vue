<template>
  <div class="min-h-screen bg-background font-sans antialiased">
    <header class="border-b bg-white">
      <div class="container mx-auto flex h-16 items-center justify-between px-4">
        <div class="flex items-center gap-2">
          <span class="text-2xl">🃏</span>
          <RouterLink to="/" class="text-lg font-bold tracking-tight hover:text-primary">
            Bisca DAD
          </RouterLink>
        </div>

        <nav class="flex items-center gap-6 text-sm font-medium">
          <RouterLink
            to="/"
            class="transition-colors hover:text-foreground/80 text-foreground/60"
            active-class="text-foreground font-bold"
          >
            Home
          </RouterLink>

          <RouterLink
            to="/about-test"
            class="transition-colors hover:text-foreground/80 text-foreground/60"
            active-class="text-foreground font-bold"
          >
            Debug
          </RouterLink>

          <RouterLink
            v-if="authStore.isLoggedIn && authStore.user?.type === 'P'"
            to="/GameHistory"
            class="transition-colors hover:text-foreground/80 text-foreground/60"
            active-class="text-foreground font-bold"
          >
            Game History
          </RouterLink>

          <RouterLink
            v-if="authStore.user?.type === 'A'"
            to="/admin/GameHistory"
            class="transition-colors text-red-600 hover:text-red-800 font-bold"
            active-class="underline"
          >
            Global Game History
          </RouterLink>

          <RouterLink
            v-if="authStore.isLoggedIn && authStore.user?.type === 'P'"
            to="/WalletHistory"
            class="transition-colors hover:text-foreground/80 text-foreground/60"
            active-class="text-foreground font-bold"
          >
            Wallet History
          </RouterLink>

          <RouterLink
            v-if="authStore.user?.type === 'A'"
            to="/admin/WalletHistory"
            class="transition-colors text-red-600 hover:text-red-800 font-bold"
            active-class="underline"
          >
            Global Wallet History
          </RouterLink>

          <RouterLink
            v-if="authStore.isLoggedIn"
            to="/leaderboard"
            class="transition-colors hover:text-foreground/80 text-foreground/60"
            active-class="text-foreground font-bold"
          >
            Leaderboard
          </RouterLink>

          <div v-if="!authStore.isLoggedIn">
            <RouterLink
              to="/login"
              class="transition-colors hover:text-foreground/80 text-foreground/60"
              active-class="text-foreground font-bold"
            >
              Login
            </RouterLink>
          </div>

          <div v-else class="flex items-center gap-4 border-l pl-6 ml-2">
            <RouterLink
              to="/profile"
              class="flex items-center gap-3 hover:bg-slate-100 p-2 rounded-lg transition-colors cursor-pointer group"
              title="Ver o meu perfil"
            >
              <div
                class="relative h-10 w-10 overflow-hidden rounded-full border border-slate-200 shadow-sm group-hover:border-indigo-300 transition-colors"
              >
                <img
                  :src="userPhotoUrl"
                  alt="Avatar"
                  class="h-full w-full object-cover"
                  @error="handleImageError"
                />
              </div>

              <div class="flex flex-col items-end justify-center">
                <span
                  class="font-bold text-foreground text-sm leading-none group-hover:text-indigo-600 transition-colors"
                >
                  {{
                    authStore.user?.nickname && authStore.user.nickname !== 'null'
                      ? authStore.user.nickname
                      : authStore.userName
                  }}
                </span>
                <span class="text-[10px] text-slate-400">Ver Perfil</span>
              </div>
            </RouterLink>

            <RouterLink v-if="authStore.user?.type !== 'A'" to="/store" title="Comprar Moedas">
              <div
                class="flex items-center gap-1 bg-yellow-100 px-2 py-1 rounded-full border border-yellow-200 hover:bg-yellow-200 cursor-pointer transition-colors shadow-sm"
              >
                <span class="text-xs font-bold text-yellow-700">
                  {{ authStore.user?.coins_balance ?? 0 }}
                </span>
                <span class="text-[10px]">💰</span>
                <span class="text-[10px] text-yellow-800 font-bold ml-1">+</span>
              </div>
            </RouterLink>

            <button
              @click="handleLogout"
              class="ml-2 text-slate-400 hover:text-red-600 transition-colors p-2"
              title="Terminar Sessão"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="lucide lucide-log-out"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg>
            </button>
          </div>
        </nav>

        <CardPreloader />
      </div>
    </header>

    <main class="container mx-auto py-6 px-4">
      <RouterView />
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useSocketStore } from '@/stores/socket'

// IMPORTANTE: Verifica se este ficheiro existe em src/components/CardPreloader.vue
import CardPreloader from '@/components/CardPreloader.vue'

const authStore = useAuthStore()
const router = useRouter()
const socketStore = useSocketStore()

onMounted(() => {
  // Verifica autenticação
  authStore.checkAuth()

  // Inicializa o socket
  socketStore.initSocket()
})

// --- Lógica da Imagem ---
const userPhotoUrl = computed(() => {
  const user = authStore.user

  if (user && user.photo_avatar_filename) {
    return `http://localhost:8000/storage/photos/${user.photo_avatar_filename}`
  }

  const name = user && user.name ? user.name.replace(' ', '+') : 'User'
  return `https://ui-avatars.com/api/?name=${name}&background=0D8ABC&color=fff&size=128&bold=true`
})

const handleImageError = (e) => {
  const user = authStore.user
  const name = user && user.name ? user.name.replace(' ', '+') : 'User'
  e.target.src = `https://ui-avatars.com/api/?name=${name}&background=0D8ABC&color=fff&size=128&bold=true`
}

const handleLogout = () => {
  authStore.logout()
  router.push('/login')
}
</script>
