import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useAPIStore } from '@/services/api' // Certifica-te que o caminho coincide com a store do Axios

// NF4: Estilos globais (Tailwind + Shadcn)
import './assets/main.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)

/**
 * NF7: Inicialização de Segurança.
 * Configuramos os intercetores do Axios logo após a Pinia estar ativa.
 * Isto garante que todos os pedidos futuros incluam o Bearer Token.
 */
const apiStore = useAPIStore()
apiStore.setupInterceptors()

// NF5: Router lida com os Guards definidos (requiresAuth, requiresAdmin)
app.use(router)

app.mount('#app')
