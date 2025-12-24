<template>
  <div class="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col">

    <NavBar />

    <main class="flex-1 w-full max-w-[1920px] mx-auto">

      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>

    </main>

    <footer class="py-6 text-center text-xs text-slate-400 border-t border-slate-200 mt-auto">
      <p>&copy; 2025 Bisca DAD. Projeto Académico.</p>
    </footer>

  </div>
</template>

<script setup>
import NavBar from '@/components/common/NavBar.vue'
// O RouterView é injetado automaticamente pelo Vue Router
</script>

<style scoped>
/* Animação suave entre páginas */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease-in-out;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
