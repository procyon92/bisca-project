<template>
  <div class="flex min-h-[90vh] items-center justify-center bg-slate-50 p-4 py-8">
    <Card class="w-full max-w-lg shadow-2xl border-t-4 border-t-indigo-600 bg-white animate-in zoom-in-95 duration-300">

      <CardHeader class="space-y-1 text-center">
        <div class="flex justify-center mb-4">
          <div class="bg-indigo-600 text-white p-3 rounded-full shadow-lg">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </div>
        </div>
        <CardTitle class="text-2xl font-bold text-slate-800">Criar Nova Conta</CardTitle>
        <CardDescription>
          Junta-te à comunidade e começa a jogar Bisca hoje mesmo.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form @submit.prevent="handleRegister" class="space-y-4">

          <div class="flex flex-col items-center gap-4 mb-6">
            <div class="relative group cursor-pointer" @click="triggerFileInput">
              <div class="w-24 h-24 rounded-full border-4 border-slate-100 overflow-hidden bg-slate-50 shadow-inner flex items-center justify-center">
                <img v-if="previewUrl" :src="previewUrl" class="w-full h-full object-cover" />
                <span v-else class="text-4xl text-slate-300">📷</span>
              </div>
              <div class="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <span class="text-white text-xs font-bold">Alterar</span>
              </div>
            </div>
            <input
              ref="fileInput"
              type="file"
              accept="image/*"
              class="hidden"
              @change="handleFileChange"
            />
            <p class="text-xs text-slate-400">Clica para adicionar uma foto (Opcional)</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="name">Nome Completo</Label>
              <Input id="name" v-model="form.name" required placeholder="João Silva" />
              <p v-if="errors.name" class="text-xs text-red-500 font-medium">{{ errors.name[0] }}</p>
            </div>
            <div class="space-y-2">
              <Label for="nickname">Nickname</Label>
              <Input id="nickname" v-model="form.nickname" required placeholder="ReiDaBisca" />
              <p v-if="errors.nickname" class="text-xs text-red-500 font-medium">{{ errors.nickname[0] }}</p>
            </div>
          </div>

          <div class="space-y-2">
            <Label for="email">Email</Label>
            <Input id="email" type="email" v-model="form.email" required placeholder="joao@exemplo.com" />
            <p v-if="errors.email" class="text-xs text-red-500 font-medium">{{ errors.email[0] }}</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="password">Password</Label>
              <Input id="password" type="password" v-model="form.password" required />
              <p v-if="errors.password" class="text-xs text-red-500 font-medium">{{ errors.password[0] }}</p>
            </div>
            <div class="space-y-2">
              <Label for="password_confirmation">Confirmar</Label>
              <Input id="password_confirmation" type="password" v-model="form.password_confirmation" required />
            </div>
          </div>

          <div v-if="generalError" class="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-200">
            {{ generalError }}
          </div>

          <Button
            type="submit"
            class="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-6 mt-4 shadow-md transition-all active:scale-95"
            :disabled="isLoading"
          >
            <span v-if="isLoading" class="flex items-center gap-2">
              <span class="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
              A criar conta...
            </span>
            <span v-else>Registar e Jogar 🚀</span>
          </Button>

        </form>
      </CardContent>

      <CardFooter class="justify-center border-t p-6 bg-slate-50 rounded-b-lg">
        <p class="text-xs text-slate-500 text-center">
          Já tens conta?
          <router-link to="/login" class="font-semibold text-indigo-600 hover:underline">
            Entra aqui
          </router-link>
        </p>
      </CardFooter>
    </Card>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAPIStore } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

// UI Components
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const router = useRouter()
const apiStore = useAPIStore()
const authStore = useAuthStore()
const toastStore = useToastStore()

// State
const isLoading = ref(false)
const generalError = ref('')
const errors = ref({}) // Backend validation errors
const fileInput = ref(null)
const previewUrl = ref(null)

const form = reactive({
  name: '',
  nickname: '',
  email: '',
  password: '',
  password_confirmation: '',
  file: null
})

// Handlers
const triggerFileInput = () => {
  fileInput.value.click()
}

const handleFileChange = (event) => {
  const file = event.target.files[0]
  if (file) {
    form.file = file
    previewUrl.value = URL.createObjectURL(file)
  }
}

const handleRegister = async () => {
  // Reset errors
  isLoading.value = true
  generalError.value = ''
  errors.value = {}

  // 1. Preparar FormData (Necessário para envio de ficheiros)
  const formData = new FormData()
  formData.append('name', form.name)
  formData.append('nickname', form.nickname)
  formData.append('email', form.email)
  formData.append('password', form.password)
  formData.append('password_confirmation', form.password_confirmation)

  if (form.file) {
    formData.append('photo_file', form.file)
  }

  try {
    // 2. Enviar Pedido
    // Nota: O apiStore.post usa axiosInstance.post, que deteta FormData e ajusta os headers
    await apiStore.post('users', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })

    toastStore.showSuccess('Conta criada com sucesso! A entrar...')

    // 3. Auto-Login Imediato
    await authStore.login({
      email: form.email,
      password: form.password
    })

    // 4. Redirecionar
    router.push('/')

  } catch (error) {
    console.error('Registo falhou:', error)

    if (error.response?.status === 422) {
      // Erros de validação do Laravel
      errors.value = error.response.data.errors || {}
      generalError.value = 'Por favor corrige os erros indicados.'
    } else {
      generalError.value = error.response?.data?.message || 'Erro ao criar conta. Tenta novamente.'
    }
  } finally {
    isLoading.value = false
  }
}
</script>
