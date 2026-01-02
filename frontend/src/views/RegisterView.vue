<template>
  <div class="flex min-h-[90vh] items-center justify-center bg-slate-50 p-4 py-8 font-sans">
    <Card class="w-full max-w-lg shadow-2xl border-t-4 border-t-indigo-600 bg-white animate-in zoom-in-95 duration-300">

      <CardHeader class="space-y-1 text-center">
        <div class="flex justify-center mb-4">
          <div class="bg-indigo-600 text-white p-3 rounded-full shadow-lg">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </div>
        </div>
        <CardTitle class="text-2xl font-black text-slate-900 tracking-tight">Criar Nova Conta</CardTitle>
        <CardDescription class="font-medium text-slate-500">
          Junta-te à comunidade e ganha <span class="text-indigo-600 font-bold">10 moedas</span> de bónus!
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form @submit.prevent="handleRegister" class="space-y-4">

          <div class="flex flex-col items-center gap-4 mb-6">
            <div class="relative group cursor-pointer" @click="triggerFileInput" title="Escolher Foto">
              <div class="w-24 h-24 rounded-full border-4 border-slate-100 overflow-hidden bg-slate-50 shadow-inner flex items-center justify-center transition-all group-hover:border-indigo-200">
                <img v-if="previewUrl" :src="previewUrl" class="w-full h-full object-cover" />
                <span v-else class="text-4xl text-slate-300">📷</span>
              </div>
              <div class="absolute inset-0 bg-indigo-600/20 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <span class="text-indigo-900 text-[10px] font-black uppercase bg-white/90 px-2 py-1 rounded">Alterar</span>
              </div>
            </div>
            <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="handleFileChange" />
            <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Foto de Perfil (Opcional)</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label class="text-xs font-black uppercase tracking-tighter text-slate-500">Nome Próprio</Label>
              <Input v-model="form.name" required placeholder="Ex: João Silva" class="h-11 border-slate-200" />
              <p v-if="errors.name" class="text-[10px] text-red-500 font-bold uppercase">{{ errors.name[0] }}</p>
            </div>
            <div class="space-y-2">
              <Label class="text-xs font-black uppercase tracking-tighter text-slate-500">Nickname (Público)</Label>
              <Input v-model="form.nickname" required placeholder="Ex: BiscaPro" class="h-11 border-slate-200" />
              <p v-if="errors.nickname" class="text-[10px] text-red-500 font-bold uppercase">{{ errors.nickname[0] }}</p>
            </div>
          </div>

          <div class="space-y-2">
            <Label class="text-xs font-black uppercase tracking-tighter text-slate-500">Endereço de Email</Label>
            <Input type="email" v-model="form.email" required placeholder="joao@exemplo.com" class="h-11 border-slate-200" />
            <p v-if="errors.email" class="text-[10px] text-red-500 font-bold uppercase">{{ errors.email[0] }}</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label class="text-xs font-black uppercase tracking-tighter text-slate-500">Password</Label>
              <Input type="password" v-model="form.password" required class="h-11 border-slate-200" />
              <p v-if="errors.password" class="text-[10px] text-red-500 font-bold uppercase">{{ errors.password[0] }}</p>
            </div>
            <div class="space-y-2">
              <Label class="text-xs font-black uppercase tracking-tighter text-slate-500">Confirmar</Label>
              <Input type="password" v-model="form.password_confirmation" required class="h-11 border-slate-200" />
            </div>
          </div>

          <div v-if="generalError" class="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-lg border border-red-100 animate-shake">
            ⚠️ {{ generalError }}
          </div>

          <Button
            type="submit"
            class="w-full bg-slate-900 hover:bg-black text-white font-black py-7 mt-4 shadow-xl transition-all active:scale-95 disabled:opacity-50"
            :disabled="isLoading"
          >
            <span v-if="isLoading" class="flex items-center gap-2">
              <span class="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
              A CRIAR CONTA...
            </span>
            <span v-else class="uppercase tracking-widest text-sm">Registar e Jogar 🚀</span>
          </Button>

        </form>
      </CardContent>

      <CardFooter class="justify-center border-t p-6 bg-slate-50 rounded-b-lg">
        <p class="text-xs text-slate-500 text-center font-medium">
          Já fazes parte da comunidade?
          <router-link to="/login" class="font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-tighter ml-1">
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
import { useAuthStore } from '@/stores/auth' // Usamos diretamente a AuthStore
import { useToastStore } from '@/stores/toast'

// UI Components
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const isLoading = ref(false)
const generalError = ref('')
const errors = ref({})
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

const triggerFileInput = () => fileInput.value.click()

const handleFileChange = (event) => {
  const file = event.target.files[0]
  if (file) {
    form.file = file
    previewUrl.value = URL.createObjectURL(file)
  }
}

/**
 * G1: Processa o registo e auto-login.
 */
const handleRegister = async () => {
  isLoading.value = true
  generalError.value = ''
  errors.value = {}

  // NF2: Preparar Multipart para upload de foto
  const formData = new FormData()
  formData.append('name', form.name)
  formData.append('nickname', form.nickname)
  formData.append('email', form.email)
  formData.append('password', form.password)
  formData.append('password_confirmation', form.password_confirmation)
  if (form.file) formData.append('photo_file', form.file)

  try {
    // CORREÇÃO: Usamos authStore.register que chama a rota correta '/register'
    await authStore.register(formData)

    toastStore.showSuccess('Conta criada! Bem-vindo ao Bisca DAD.')

    // Se a store não tiver feito o login automático (caso a API /register não devolva token)
    // fazemos o login explícito aqui.
    if (!authStore.isLoggedIn) {
        await authStore.login({
            email: form.email,
            password: form.password
        })
    }

    router.push('/')

  } catch (error) {
    if (error.response?.status === 422) {
      errors.value = error.response.data.errors || {}
      generalError.value = 'Existem erros no formulário.'
    } else {
      generalError.value = error.response?.data?.message || 'Erro ao comunicar com o servidor.'
    }
  } finally {
    isLoading.value = false
  }
}
</script>