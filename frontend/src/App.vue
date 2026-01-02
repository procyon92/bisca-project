<template>
  <GlobalToaster />

  <CardPreloader v-once />

  <RouterView />
</template>

<script setup>
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import GlobalToaster from '@/components/common/GlobalToaster.vue'
import CardPreloader from './components/common/CardPreloader.vue'

const authStore = useAuthStore()

/**
 * NF8: Inicialização Crítica.
 * Ao carregar a aplicação (onMounted), verificamos se existe uma sessão válida.
 */
onMounted(async () => {
  // Tenta restaurar o utilizador a partir do token no localStorage.
  // Se for bem-sucedido, o checkAuth() também inicializa o SocketService.
  await authStore.checkAuth()
})
</script>

<style>
/* Estilos globais básicos para garantir que o layout ocupa o ecrã inteiro */
html, body, #app {
  height: 100%;
  margin: 0;
  padding: 0;
  overflow-x: hidden;
}

/* NF4: Tipografia e suavização de renderização */
body {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
</style>
