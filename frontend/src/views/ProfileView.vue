<template>
  <div class="flex min-h-[90vh] items-center justify-center bg-slate-50 p-4 py-8">
    <Card class="w-full max-w-md shadow-lg border-t-4 border-t-indigo-600 relative bg-white animate-in fade-in duration-500">

      <CardHeader class="flex flex-col items-center pb-2">
        <div class="relative h-32 w-32 mb-4 group">

          <img
            :src="displayPhotoUrl"
            alt="Avatar"
            class="h-full w-full rounded-full object-cover border-4 border-white shadow-lg bg-slate-100 transition-transform duration-300"
            :class="isEditing ? 'group-hover:scale-105' : ''"
            @error="handleImageError"
          />

          <template v-if="isEditing">
            <label class="absolute bottom-0 right-0 bg-indigo-600 hover:bg-indigo-700 text-white p-2.5 rounded-full cursor-pointer shadow-md transition-all border-2 border-white flex items-center justify-center z-10 hover:scale-110 active:scale-95">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
              <input type="file" class="hidden" accept="image/*" @change="handleFileChange">
            </label>

            <button
              v-if="(user.photo_avatar_filename || previewPhotoUrl) && !deletePhoto"
              @click.prevent="handleDeletePhoto"
              class="absolute bottom-0 left-0 bg-red-600 hover:bg-red-700 text-white p-2.5 rounded-full cursor-pointer shadow-md transition-all border-2 border-white flex items-center justify-center z-10 hover:scale-110 active:scale-95"
              title="Remover foto"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            </button>
          </template>
        </div>

        <div class="text-center space-y-1">
          <CardTitle class="text-2xl font-bold text-slate-900">{{ user.name }}</CardTitle>
          <CardDescription class="text-lg font-medium text-indigo-600 h-6 flex items-center justify-center">
            <span>{{ user.nickname ? `@${user.nickname}` : '' }}</span>
          </CardDescription>
        </div>

        <div class="mt-4 flex items-center gap-2 bg-yellow-50 px-5 py-2 rounded-full border border-yellow-200 shadow-sm cursor-help" title="Saldo Disponível">
          <span class="text-xl">💰</span>
          <span class="font-bold text-yellow-700 text-lg font-mono">{{ user.coins_balance ?? 0 }}</span>
        </div>
      </CardHeader>

      <CardContent class="space-y-6 pt-6">
        <form @submit.prevent="saveProfile" class="space-y-4">

          <div class="space-y-1">
            <Label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Nome</Label>
            <div v-if="!isEditing" class="text-slate-700 font-medium bg-slate-50 p-2.5 rounded border border-slate-200">
              {{ user.name }}
            </div>
            <div v-else>
               <Input v-model="formData.name" required class="bg-white" />
               <p v-if="validationErrors.name" class="text-xs text-red-500 mt-1">{{ validationErrors.name[0] }}</p>
            </div>
          </div>

          <div class="space-y-1">
            <Label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Nickname</Label>
            <div v-if="!isEditing" class="text-slate-700 font-medium bg-slate-50 p-2.5 rounded border border-slate-200">
              {{ (user.nickname && user.nickname !== 'null') ? user.nickname : '-' }}
            </div>
            <div v-else>
               <Input v-model="formData.nickname" placeholder="Ex: Ace" class="bg-white" />
               <p v-if="validationErrors.nickname" class="text-xs text-red-500 mt-1">{{ validationErrors.nickname[0] }}</p>
            </div>
          </div>

          <div class="space-y-1">
            <Label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Email</Label>
            <div v-if="!isEditing" class="text-slate-700 font-medium bg-slate-50 p-2.5 rounded border border-slate-200">
              {{ user.email }}
            </div>
            <div v-else>
              <Input v-model="formData.email" type="email" required class="bg-white" />
              <p v-if="validationErrors.email" class="text-xs text-red-500 mt-1">{{ validationErrors.email[0] }}</p>
            </div>
          </div>

          <div v-if="isEditing" class="space-y-1 bg-slate-50 p-3 rounded-md border border-slate-200 animate-in fade-in slide-in-from-top-2">
            <Label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Nova Password</Label>
            <Input v-model="formData.password" type="password" placeholder="Deixa em branco para manter" class="bg-white" />
            <p class="text-[10px] text-slate-400">Mínimo 3 caracteres se alterada.</p>
          </div>

          <div v-if="errorMessage" class="text-sm text-red-600 font-bold text-center bg-red-50 p-2 rounded border border-red-200 flex items-center justify-center gap-2">
            ⚠️ {{ errorMessage }}
          </div>
        </form>

        <div v-if="!isEditing" class="pt-4 border-t space-y-3">
          <Button variant="outline" class="w-full justify-between" @click="$router.push('/history/games')">
             <span>📜 Histórico de Jogos</span>
             <span class="text-slate-400">→</span>
          </Button>
          <Button variant="outline" class="w-full justify-between" @click="$router.push('/history/wallet')">
             <span>🪙 Movimentos de Conta</span>
             <span class="text-slate-400">→</span>
          </Button>

          <div v-if="user.type !== 'A'" class="pt-2 text-center">
            <button
              @click="showDeleteModal = true"
              class="text-red-400 text-xs font-bold hover:text-red-600 hover:underline transition-colors"
            >
              Apagar a minha conta permanentemente
            </button>
          </div>
        </div>
      </CardContent>

      <CardFooter class="flex justify-between border-t p-6 bg-slate-50 rounded-b-lg">
        <template v-if="!isEditing">
          <Button variant="ghost" @click="$router.push('/')">Voltar</Button>
          <Button class="bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm" @click="startEditing">
            Editar Perfil
          </Button>
        </template>
        <template v-else>
          <Button variant="ghost" @click="cancelEditing">Cancelar</Button>
          <Button class="bg-green-600 text-white hover:bg-green-700 shadow-sm min-w-[140px]" @click="saveProfile" :disabled="isLoading">
            <span v-if="isLoading" class="animate-spin mr-2">⏳</span>
            {{ isLoading ? 'A guardar...' : 'Guardar' }}
          </Button>
        </template>
      </CardFooter>
    </Card>

    <div v-if="showDeleteModal" class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all scale-100">
        <div class="p-6 text-center space-y-4">
          <div class="mx-auto bg-red-100 w-16 h-16 rounded-full flex items-center justify-center text-red-600 text-3xl mb-2">
            ⚠️
          </div>
          <h3 class="text-xl font-bold text-slate-900">Tem a certeza?</h3>
          <p class="text-sm text-slate-500 leading-relaxed">
            Esta ação é <b>irreversível</b>. <br> Perderás todas as moedas e histórico.
            <br><br><span class="font-bold text-slate-700">Introduz a password para confirmar:</span>
          </p>

          <Input
            v-model="deletePassword"
            type="password"
            placeholder="A tua password atual"
            class="mt-4 text-center border-slate-300 focus:border-red-500 focus:ring-red-500"
          />

          <p v-if="deleteError" class="text-xs text-red-600 font-bold bg-red-50 p-2 rounded border border-red-100">{{ deleteError }}</p>
        </div>

        <div class="bg-slate-50 px-6 py-4 flex gap-3 justify-center border-t border-slate-100">
          <Button variant="outline" @click="closeDeleteModal" class="flex-1">Cancelar</Button>
          <Button
            class="bg-red-600 hover:bg-red-700 text-white flex-1 font-bold shadow-md"
            @click="confirmDeleteAccount"
            :disabled="isDeleting || !deletePassword"
          >
            {{ isDeleting ? 'A apagar...' : 'Sim, apagar' }}
          </Button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAPIStore } from '@/services/api'
import { useToastStore } from '@/stores/toast'

// UI Components
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const authStore = useAuthStore()
const apiStore = useAPIStore()
const toastStore = useToastStore()
const router = useRouter()

const user = computed(() => authStore.user || {})

// Estados Gerais
const isEditing = ref(false)
const isLoading = ref(false)
const errorMessage = ref('')
const validationErrors = ref({})

// Estados de Imagem
const previewPhotoUrl = ref(null)
const newPhotoFile = ref(null)
const deletePhoto = ref(false)

// Estados de Apagar Conta
const showDeleteModal = ref(false)
const deletePassword = ref('')
const deleteError = ref('')
const isDeleting = ref(false)

// Form Data
const formData = reactive({
  name: '',
  nickname: '',
  email: '',
  password: ''
})

// --- COMPUTED ---
const displayPhotoUrl = computed(() => {
  if (deletePhoto.value) {
    // Se marcou para apagar, mostra avatar gerado
    const name = user.value.name ? user.value.name.replace(' ', '+') : 'User'
    return `https://ui-avatars.com/api/?name=${name}&background=6366f1&color=fff&size=128&bold=true`
  }
  if (previewPhotoUrl.value) {
    return previewPhotoUrl.value
  }
  if (user.value.photo_avatar_filename) {
    return `http://localhost:8000/storage/photos/${user.value.photo_avatar_filename}`
  }
  const name = user.value.name ? user.value.name.replace(' ', '+') : 'User'
  return `https://ui-avatars.com/api/?name=${name}&background=6366f1&color=fff&size=128&bold=true`
})

const handleImageError = (e) => {
  const name = user.value.name ? user.value.name.replace(' ', '+') : 'User'
  e.target.src = `https://ui-avatars.com/api/?name=${name}&background=ccc&size=128`
}

// --- ACTIONS: EDIÇÃO ---

const startEditing = () => {
  formData.name = user.value.name
  formData.nickname = (user.value.nickname && user.value.nickname !== 'null') ? user.value.nickname : ''
  formData.email = user.value.email
  formData.password = ''

  newPhotoFile.value = null
  previewPhotoUrl.value = null
  deletePhoto.value = false
  errorMessage.value = ''
  validationErrors.value = {}

  isEditing.value = true
}

const cancelEditing = () => {
  isEditing.value = false
  previewPhotoUrl.value = null
  deletePhoto.value = false
  errorMessage.value = ''
}

const handleFileChange = (event) => {
  const file = event.target.files[0]
  if (file) {
    newPhotoFile.value = file
    previewPhotoUrl.value = URL.createObjectURL(file)
    deletePhoto.value = false
  }
}

const handleDeletePhoto = () => {
  deletePhoto.value = true
  newPhotoFile.value = null
  previewPhotoUrl.value = null
}

const saveProfile = async () => {
  isLoading.value = true
  errorMessage.value = ''
  validationErrors.value = {}

  try {
    const data = new FormData()
    // Laravel Method Spoofing para upload de ficheiros em PUT
    data.append('_method', 'PUT')
    data.append('name', formData.name)
    data.append('email', formData.email)

    // Nickname opcional
    if (formData.nickname) data.append('nickname', formData.nickname)

    // Password opcional
    if (formData.password) data.append('password', formData.password)

    // Foto
    if (newPhotoFile.value) data.append('photo_file', newPhotoFile.value)
    if (deletePhoto.value) data.append('delete_photo', '1')

    // Enviar (Endpoint: POST /api/users/{id})
    const response = await apiStore.post(`users/${user.value.id}`, data, {
        headers: { 'Content-Type': 'multipart/form-data' }
    })

    // Atualizar dados locais
    const updatedUser = response.data.data ? response.data.data : response.data
    authStore.user = updatedUser

    // Sucesso
    isEditing.value = false
    toastStore.showSuccess('Perfil atualizado com sucesso!')

  } catch (error) {
    console.error(error)
    if (error.response?.status === 422) {
      validationErrors.value = error.response.data.errors || {}
      errorMessage.value = 'Verifica os campos assinalados.'
    } else if (error.response?.data?.message) {
      errorMessage.value = error.response.data.message
    } else {
      errorMessage.value = 'Ocorreu um erro ao guardar.'
    }
  } finally {
    isLoading.value = false
  }
}

// --- ACTIONS: APAGAR CONTA ---

const closeDeleteModal = () => {
  showDeleteModal.value = false
  deletePassword.value = ''
  deleteError.value = ''
}

const confirmDeleteAccount = async () => {
  if (!deletePassword.value) {
    deleteError.value = 'Por favor, introduz a tua password.'
    return
  }

  isDeleting.value = true
  deleteError.value = ''

  try {
    // Delete com body (password)
    await apiStore.delete(`users/${user.value.id}`, {
      data: { password: deletePassword.value }
    })

    toastStore.showSuccess('A tua conta foi apagada.')

    // Logout e redirecionar
    authStore.logout()
    router.push('/login')

  } catch (error) {
    console.error(error)
    if (error.response?.status === 422 || error.response?.status === 403) {
      deleteError.value = error.response.data.message || 'Password incorreta.'
    } else {
      deleteError.value = 'Erro ao comunicar com o servidor.'
    }
  } finally {
    isDeleting.value = false
  }
}
</script>
