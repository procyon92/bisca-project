<template>
  <div class="flex min-h-[80vh] items-center justify-center bg-slate-50 p-4">
    <Card class="w-full max-w-md shadow-xl border-t-4 border-t-green-600 bg-white animate-in zoom-in-95 duration-300">

      <CardHeader class="space-y-1">
        <div class="flex justify-center mb-4">
          <div class="bg-slate-900 text-white p-3 rounded-xl shadow-md transform -rotate-6 transition-transform hover:rotate-0">
            <span class="text-3xl">♠</span>
          </div>
        </div>
        <CardTitle class="text-2xl font-bold text-center text-slate-800">Bem-vindo de volta</CardTitle>
        <CardDescription class="text-center">
          Introduz as tuas credenciais para entrar na mesa.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form @submit.prevent="handleLogin" class="space-y-4">

          <div class="space-y-2">
            <Label for="email">Email</Label>
            <Input
              id="email"
              type="email"
              v-model="credentials.email"
              placeholder="exemplo@email.com"
              required
              class="bg-slate-50 focus:bg-white transition-colors"
            />
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <Label for="password">Password</Label>
              </div>
            <Input
              id="password"
              type="password"
              v-model="credentials.password"
              required
              class="bg-slate-50 focus:bg-white transition-colors"
            />
          </div>

          <div v-if="errorMessage" class="p-3 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-md flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
            </svg>
            {{ errorMessage }}
          </div>

          <Button
            type="submit"
            class="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-6 shadow-md transition-all active:scale-95"
            :disabled="isLoading"
          >
            <span v-if="isLoading" class="flex items-center gap-2">
              <span class="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
              A verificar...
            </span>
            <span v-else>Entrar</span>
          </Button>
        </form>
      </CardContent>

      <CardFooter class="justify-center border-t p-6 bg-slate-50 rounded-b-lg">
        <p class="text-xs text-slate-500 text-center">
          Não tens conta?
          <router-link
            to="/register"
            class="font-semibold text-indigo-600 hover:text-indigo-500 hover:underline transition-colors"
          >
            Regista-te aqui e ganha 10 moedas!
          </router-link>
        </p>
      </CardFooter>
    </Card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

// Importar componentes Shadcn
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const toastStore = useToastStore()

const credentials = ref({
  email: '',
  password: ''
})

const isLoading = ref(false)
const errorMessage = ref('')

const handleLogin = async () => {
  isLoading.value = true
  errorMessage.value = ''

  try {
    await authStore.login(credentials.value)

    // Feedback visual
    toastStore.showSuccess(`Bem-vindo de volta, ${authStore.user.nickname}!`)

    // Redirecionamento inteligente: Se havia uma rota pendente (ex: tentou entrar no lobby sem login), vai para lá.
    // Caso contrário, vai para a home.
    const redirectPath = route.query.redirect || '/'
    router.push(redirectPath)

  } catch (error) {
    console.error("Login failed:", error)

    // Tratamento de erros específico
    if (error.response?.status === 401) {
      errorMessage.value = 'Credenciais inválidas. Verifica o email e a password.'
    } else if (error.response?.data?.message) {
      errorMessage.value = error.response.data.message
    } else {
      errorMessage.value = 'Erro ao conectar ao servidor. Tenta novamente.'
    }
  } finally {
    isLoading.value = false
  }
}
</script>
