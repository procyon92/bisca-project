<template>
    <div class="flex min-h-[80vh] items-center justify-center bg-slate-50 p-4">
        <Card class="w-full max-w-md shadow-lg border-t-4 border-t-indigo-600">

            <CardHeader class="flex flex-col items-center pb-2">

                <div class="relative h-28 w-28 mb-4">
                    <img :src="previewPhotoUrl || userPhotoUrl" alt="Avatar"
                        class="h-full w-full rounded-full object-cover border-4 border-white shadow-lg bg-slate-100"
                        @error="handleImageError" />

                    <label v-if="isEditing"
                        class="absolute bottom-0 right-0 bg-indigo-600 hover:bg-indigo-700 text-white p-2.5 rounded-full cursor-pointer shadow-md transition-all border-2 border-white flex items-center justify-center"
                        title="Alterar foto">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                            <path d="m15 5 4 4" />
                        </svg>

                        <input type="file" class="hidden" accept="image/*" @change="handleFileChange">
                    </label>
                </div>

                <div v-if="!isEditing" class="text-center space-y-1">
                    <CardTitle class="text-2xl font-bold text-slate-900">{{ user.name }}</CardTitle>
                    <CardDescription class="text-lg font-medium text-indigo-600 h-8 flex items-center justify-center">
                        <span v-if="user.nickname && user.nickname !== 'null'">
                            @{{ user.nickname }}
                        </span>

                        <span v-else class="text-sm text-slate-400 font-normal italic">
                            (Sem apelido definido)
                        </span>
                    </CardDescription>
                </div>

                <div v-else class="text-center mb-2">
                    <p class="text-sm font-medium text-slate-500">A editar perfil...</p>
                </div>

                <div
                    class="mt-2 flex items-center gap-2 bg-yellow-50 px-4 py-1.5 rounded-full border border-yellow-200 shadow-sm">
                    <span class="text-xl">💰</span>
                    <span class="font-bold text-yellow-700 text-lg">{{ user.coins_balance }} Moedas</span>
                </div>

            </CardHeader>

            <CardContent class="space-y-6 pt-6">

                <form @submit.prevent="saveProfile" class="space-y-4">

                    <div class="space-y-1">
                        <Label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Nome</Label>
                        <div v-if="!isEditing"
                            class="text-slate-700 font-medium bg-slate-50 p-2 rounded border border-slate-200">
                            {{ user.name }}
                        </div>
                        <Input v-else v-model="formData.name" required />
                    </div>

                    <div class="space-y-1">
                        <Label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Nickname</Label>
                        <div v-if="!isEditing"
                            class="text-slate-700 font-medium bg-slate-50 p-2 rounded border border-slate-200">
                            <span v-if="user.nickname && user.nickname !== 'null'">
                                {{ user.nickname }}
                            </span>

                            <span v-else class="text-sm text-slate-400 font-normal italic">
                                (Sem apelido definido)
                            </span>
                        </div>
                        <Input v-else v-model="formData.nickname" required />
                    </div>

                    <div class="space-y-1">
                        <Label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Email</Label>
                        <div v-if="!isEditing"
                            class="text-slate-700 font-medium bg-slate-50 p-2 rounded border border-slate-200">
                            {{ user.email }}
                        </div>
                        <Input v-else v-model="formData.email" type="email" required />
                    </div>

                    <div v-if="isEditing" class="space-y-1 bg-slate-50 p-3 rounded-md border border-slate-200">
                        <Label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Nova
                            Password</Label>
                        <Input v-model="formData.password" type="password"
                            placeholder="Deixa em branco para manter a atual" />
                        <p class="text-[10px] text-slate-500">Mínimo 3 caracteres.</p>
                    </div>

                    <div v-if="errorMessage" class="text-sm text-red-600 font-bold text-center">
                        {{ errorMessage }}
                    </div>

                </form>
            </CardContent>

            <CardFooter class="flex justify-between border-t p-6 bg-slate-50 rounded-b-lg">
                <template v-if="!isEditing">
                    <Button variant="outline" @click="$router.push('/')">Voltar</Button>

                    <Button class="bg-indigo-600 text-white hover:bg-indigo-700" @click="startEditing">
                        Editar Perfil
                    </Button>
                </template>

                <template v-else>
                    <Button variant="ghost" @click="cancelEditing">Cancelar</Button>
                    <Button class="bg-green-600 text-white hover:bg-green-700" @click="saveProfile"
                        :disabled="isLoading">
                        {{ isLoading ? 'A guardar...' : 'Guardar Alterações' }}
                    </Button>
                </template>
            </CardFooter>
        </Card>
    </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'
import { useRouter } from 'vue-router'

// Imports UI
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const authStore = useAuthStore()
const router = useRouter()

// Computed User
const user = computed(() => authStore.user || {})

// Variáveis de Estado
const isEditing = ref(false)
const isLoading = ref(false)
const errorMessage = ref('')
const previewPhotoUrl = ref(null)
const newPhotoFile = ref(null)

// Formulário
const formData = reactive({
    name: '',
    nickname: '',
    email: '',
    password: ''
})

// --- LÓGICA DA IMAGEM PADRÃO (UI AVATARS) ---

const userPhotoUrl = computed(() => {
    // 1. Se existir um ficheiro na base de dados, tenta carregá-lo
    if (user.value.photo_avatar_filename) {
        return `http://localhost:8000/storage/photos/${user.value.photo_avatar_filename}`
    }

    // 2. Se NÃO existir, gera o avatar com as iniciais
    // O ".value" aqui é necessário porque 'user' é um computed ref dentro deste ficheiro
    const name = user.value.name ? user.value.name.replace(' ', '+') : 'User';
    return `https://ui-avatars.com/api/?name=${name}&background=0D8ABC&color=fff&size=128&bold=true`
})

// Função de segurança: se a imagem do servidor der erro (404), carrega as iniciais
const handleImageError = (e) => {
    const name = user.value.name ? user.value.name.replace(' ', '+') : 'User';
    e.target.src = `https://ui-avatars.com/api/?name=${name}&background=0D8ABC&color=fff&size=128&bold=true`
}

// --- FUNÇÃO QUE ATIVA A EDIÇÃO ---
const startEditing = () => {
    console.log('Botão Editar Clicado!') // <--- Vê se isto aparece na consola (F12)

    // Copiar dados
    formData.name = user.value.name
    formData.nickname = user.value.nickname
    formData.email = user.value.email
    formData.password = ''

    // Limpar estados
    newPhotoFile.value = null
    previewPhotoUrl.value = null
    errorMessage.value = ''

    // Ativar modo edição
    isEditing.value = true
    console.log('Modo de edição agora é:', isEditing.value)
}

const cancelEditing = () => {
    isEditing.value = false
    previewPhotoUrl.value = null
    newPhotoFile.value = null
    errorMessage.value = ''
}

const handleFileChange = (event) => {
    const file = event.target.files[0]
    if (file) {
        newPhotoFile.value = file
        previewPhotoUrl.value = URL.createObjectURL(file)
    }
}

const saveProfile = async () => {
    console.log('A tentar guardar...')
    isLoading.value = true
    errorMessage.value = ''

    try {
        const data = new FormData()
        // Laravel precisa disto para PUT com ficheiros
        data.append('_method', 'PUT')
        data.append('name', formData.name)
        data.append('nickname', formData.nickname)
        data.append('email', formData.email)

        if (formData.password) {
            data.append('password', formData.password)
        }

        if (newPhotoFile.value) {
            data.append('photo', newPhotoFile.value)
        }

        // URL DA API
        const response = await axios.post(`http://localhost:8000/api/users/${user.value.id}`, data)

        console.log('Guardado com sucesso:', response.data)

        // Atualizar Store
        authStore.user = response.data.data

        // Fechar edição
        isEditing.value = false
        alert('Perfil atualizado com sucesso!')

    } catch (error) {
        console.error('Erro ao guardar:', error)
        if (error.response && error.response.data.message) {
            errorMessage.value = error.response.data.message
        } else if (error.response && error.response.data.errors) {
            errorMessage.value = Object.values(error.response.data.errors)[0][0]
        } else {
            errorMessage.value = 'Erro ao atualizar perfil.'
        }
    } finally {
        isLoading.value = false
    }
}
</script>