<template>
  <Transition name="fade">
    <div
      v-if="fullScreen && visible"
      class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm"
    >
      <div
        class="animate-spin rounded-full border-t-indigo-600 border-slate-200"
        :class="[sizeClasses, borderClasses]"
      ></div>
      <p v-if="text" class="mt-4 text-sm font-semibold text-slate-600 animate-pulse">
        {{ text }}
      </p>
    </div>

    <div
      v-else-if="visible"
      class="flex flex-col items-center justify-center p-4"
      :class="containerClasses"
    >
      <div
        class="animate-spin rounded-full border-t-indigo-600 border-slate-200"
        :class="[sizeClasses, borderClasses]"
      ></div>
      <p v-if="text" class="mt-3 text-xs font-medium text-slate-500">
        {{ text }}
      </p>
    </div>
  </Transition>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: true
  },
  text: {
    type: String,
    default: '' // Ex: "A carregar..."
  },
  fullScreen: {
    type: Boolean,
    default: false
  },
  size: {
    type: String,
    default: 'md',
    validator: (value) => ['sm', 'md', 'lg', 'xl'].includes(value)
  },
  className: {
    type: String,
    default: ''
  }
})

// Classes de Tamanho
const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm': return 'h-5 w-5'
    case 'lg': return 'h-12 w-12'
    case 'xl': return 'h-16 w-16'
    default: return 'h-8 w-8' // md
  }
})

// Classes de Espessura da Borda
const borderClasses = computed(() => {
  switch (props.size) {
    case 'sm': return 'border-2'
    case 'xl': return 'border-[5px]'
    default: return 'border-4'
  }
})

const containerClasses = computed(() => props.className)
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
