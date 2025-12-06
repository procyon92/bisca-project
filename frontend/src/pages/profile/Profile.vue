<template>
    <div class="flex min-h-[80vh] items-center justify-center bg-slate-50 p-4">
        <Card class="w-full max-w-md shadow-lg border-t-4 border-t-indigo-600 relative">

            <CardHeader class="flex flex-col items-center pb-2">
                <div class="relative h-28 w-28 mb-4">
                    <img :src="deletePhoto ? `https://ui-avatars.com/api/?name=${user.name}&background=0D8ABC&color=fff&size=128&bold=true` : (previewPhotoUrl || userPhotoUrl)"
                        alt="Avatar"
                        class="h-full w-full rounded-full object-cover border-4 border-white shadow-lg bg-slate-100"
                        @error="handleImageError" />

                    <template v-if="isEditing">
                        <label
                            class="absolute bottom-0 right-0 bg-indigo-600 hover:bg-indigo-700 text-white p-2.5 rounded-full cursor-pointer shadow-md transition-all border-2 border-white flex items-center justify-center z-10">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                                fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                                stroke-linejoin="round">
                                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                                <path d="m15 5 4 4" />
                            </svg>
                            <input type="file" class="hidden" accept="image/*" @change="handleFileChange">
                        </label>

                        <button v-if="(user.photo_avatar_filename || previewPhotoUrl) && !deletePhoto"
                            @click.prevent="handleDeletePhoto"
                            class="absolute bottom-0 left-0 bg-red-600 hover:bg-red-700 text-white p-2.5 rounded-full cursor-pointer shadow-md transition-all border-2 border-white flex items-center justify-center z-10">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                                fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                                stroke-linejoin="round">
                                <path d="M3 6h18" />
                                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                            </svg>
                        </button>
                    </template>
                </div>

                <div class="text-center space-y-1">
                    <CardTitle class="text-2xl font-bold text-slate-900">{{ user.name }}</CardTitle>
                    <CardDescription class="text-lg font-medium text-indigo-600 h-8 flex items-center justify-center">
                        <span v-if="hasNickname">@{{ user.nickname }}</span>
                        <span v-else class="text-sm text-slate-400 font-normal italic">(Sem apelido)</span>
                    </CardDescription>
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
                            class="text-slate-700 font-medium bg-slate-50 p-2 rounded border border-slate-200">{{
                            user.name }}</div>
                        <Input v-else v-model="formData.name" required />
                    </div>

                    <div class="space-y-1">
                        <Label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Nickname</Label>
                        <div v-if="!isEditing"
                            class="text-slate-700 font-medium bg-slate-50 p-2 rounded border border-slate-200">{{
                                hasNickname ? user.nickname : '-' }}</div>
                        <Input v-else v-model="formData.nickname" placeholder="Ex: Ace" />
                    </div>

                    <div class="space-y-1">
                        <Label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Email</Label>
                        <div v-if="!isEditing"
                            class="text-slate-700 font-medium bg-slate-50 p-2 rounded border border-slate-200">{{
                            user.email }}</div>
                        <Input v-else v-model="formData.email" type="email" required />
                    </div>

                    <div v-if="isEditing" class="space-y-1 bg-slate-50 p-3 rounded-md border border-slate-200">
                        <Label class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Nova
                            Password</Label>
                        <Input v-model="formData.password" type="password" placeholder="Deixa em branco para manter" />
                    </div>

                    <div v-if="errorMessage" class="text-sm text-red-600 font-bold text-center bg-red-50 p-2 rounded">
                        {{ errorMessage }}
                    </div>
                </form>

                <div v-if="!isEditing && user.type !== 'A'" class="pt-6 border-t mt-6">
                    <button @click="showDeleteModal = true"
                        class="text-red-500 text-xs font-bold hover:text-red-700 flex items-center gap-1 mx-auto hover:underline">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 6h18" />
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                        Apagar a minha conta
                    </button>
                </div>

            </CardContent>

            <CardFooter class="flex justify-between border-t p-6 bg-slate-50 rounded-b-lg">
                <template v-if="!isEditing">
                    <Button variant="outline" @click="$router.push('/')">Voltar</Button>
                    <Button class="bg-indigo-600 text-white hover:bg-indigo-700" @click="startEditing">Editar
                        Perfil</Button>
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

        <div v-if="showDeleteModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div class="bg-white rounded-lg shadow-2xl w-full max-w-sm overflow-hidden">
                <div class="p-6 text-center space-y-4">
                    <div
                        class="mx-auto bg-red-100 w-12 h-12 rounded-full flex items-center justify-center text-red-600">
                        ⚠️
                    </div>
                    <h3 class="text-lg font-bold text-slate-900">Apagar Conta?</h3>
                    <p class="text-sm text-slate-500">
                        Esta ação é irreversível. Vais perder todas as tuas moedas e histórico.
                        <br><strong>Introduz a tua password para confirmar.</strong>
                    </p>

                    <Input v-model="deletePassword" type="password" placeholder="A tua password"
                        class="mt-2 text-center" />

                    <p v-if="deleteError" class="text-xs text-red-600 font-bold">{{ deleteError }}</p>
                </div>
                <div class="bg-slate-50 px-6 py-4 flex gap-3 justify-center">
                    <Button variant="outline" @click="closeDeleteModal">Cancelar</Button>
                    <Button class="bg-red-600 hover:bg-red-700 text-white" @click="confirmDeleteAccount"
                        :disabled="isDeleting">
                        {{ isDeleting ? 'A apagar...' : 'Sim, apagar conta' }}
                    </Button>
                </div>
            </div>
        </div>

    </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'
import { useRouter } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const authStore = useAuthStore()
const router = useRouter()
const user = computed(() => authStore.user || {})

// Estados Gerais
const isEditing = ref(false)
const isLoading = ref(false)
const errorMessage = ref('')

// Estados de Imagem
const previewPhotoUrl = ref(null)
const newPhotoFile = ref(null)
const deletePhoto = ref(false)

// Estados de Apagar Conta
const showDeleteModal = ref(false)
const deletePassword = ref('')
const deleteError = ref('')
const isDeleting = ref(false)

const formData = reactive({ name: '', nickname: '', email: '', password: '' })

// Lógica de Display
const hasNickname = computed(() => {
    const nick = user.value.nickname;
    return nick && nick !== 'null' && nick.trim() !== '';
})

const userPhotoUrl = computed(() => {
    if (user.value.photo_avatar_filename) {
        return `http://localhost:8000/storage/photos/${user.value.photo_avatar_filename}`
    }
    const name = user.value.name ? user.value.name.replace(' ', '+') : 'User';
    return `https://ui-avatars.com/api/?name=${name}&background=0D8ABC&color=fff&size=128&bold=true`
})

const handleImageError = (e) => {
    const name = user.value.name ? user.value.name.replace(' ', '+') : 'User';
    e.target.src = `https://ui-avatars.com/api/?name=${name}&background=0D8ABC&color=fff&size=128&bold=true`
}

// AÇÕES DE EDIÇÃO
const startEditing = () => {
    formData.name = user.value.name
    formData.nickname = hasNickname.value ? user.value.nickname : ''
    formData.email = user.value.email
    formData.password = ''
    newPhotoFile.value = null
    previewPhotoUrl.value = null
    deletePhoto.value = false
    errorMessage.value = ''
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

    try {
        const data = new FormData()
        data.append('_method', 'PUT')
        data.append('name', formData.name)
        data.append('nickname', formData.nickname)
        data.append('email', formData.email)

        if (formData.password) data.append('password', formData.password)
        if (newPhotoFile.value) data.append('photo', newPhotoFile.value)
        if (deletePhoto.value) data.append('delete_photo', '1')

        const response = await axios.post(`http://localhost:8000/api/users/${user.value.id}`, data)

        const updatedUser = response.data.data ? response.data.data : response.data;
        authStore.user = updatedUser
        isEditing.value = false
        alert('Perfil atualizado!')

    } catch (error) {
        if (error.response?.data?.message) {
            errorMessage.value = error.response.data.message
        } else {
            errorMessage.value = 'Erro ao guardar.'
        }
    } finally {
        isLoading.value = false
    }
}

// AÇÕES DE APAGAR CONTA
const closeDeleteModal = () => {
    showDeleteModal.value = false
    deletePassword.value = ''
    deleteError.value = ''
}

const confirmDeleteAccount = async () => {
    if (!deletePassword.value) {
        deleteError.value = 'Introduz a tua password.'
        return
    }

    isDeleting.value = true
    deleteError.value = ''

    try {
        // Enviar pedido DELETE com a password no body
        await axios.delete(`http://localhost:8000/api/users/${user.value.id}`, {
            data: { // Axios exige que o body do DELETE vá dentro de 'data'
                password: deletePassword.value
            }
        })

        // Sucesso: Logout e redirect
        authStore.logout() // Limpa a store
        router.push('/login')
        alert('A tua conta foi apagada com sucesso.')

    } catch (error) {
        if (error.response && error.response.status === 422) {
            deleteError.value = 'Password incorreta.'
        } else if (error.response && error.response.data.message) {
            deleteError.value = error.response.data.message
        } else {
            deleteError.value = 'Ocorreu um erro ao apagar a conta.'
        }
    } finally {
        isDeleting.value = false
    }
}
</script>