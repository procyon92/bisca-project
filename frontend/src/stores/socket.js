import { defineStore } from 'pinia'
import { inject, ref } from 'vue'
import { useAuthStore } from './auth'

export const useSocketStore = defineStore('socket', () => {
    const socket = inject('socket')
    const authStore = useAuthStore()
    
    const joined = ref(false)

    // Diz ao servidor "Estou aqui e sou este user"
    const emitJoin = () => {
        if (joined.value) return
        if (!authStore.user) return

        console.log("[Socket] A enviar evento 'join' para o servidor...")
        socket.emit('join', authStore.user)
        joined.value = true
    }

    // Inicializa os listeners (chamado no App.vue)
    const initSocket = () => {
        socket.on('connect', () => {
            console.log(`[Socket] Conectado (ID: ${socket.id})`)
            // Se já estiver logado, faz join automático
            if (authStore.isLoggedIn) {
                emitJoin()
            }
        })

        socket.on('disconnect', () => {
            console.log("[Socket] Desconectado")
            joined.value = false
        })
    }

    return {
        joined,
        emitJoin,
        initSocket
    }
})