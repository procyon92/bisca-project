<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <h2 class="text-2xl font-bold text-slate-800">Gestão de Utilizadores</h2>

      <div class="flex gap-3 w-full sm:w-auto">
        <div class="relative flex-1 sm:w-64">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
          <Input
            v-model="searchQuery"
            placeholder="Pesquisar por nome ou email..."
            class="pl-10 bg-white"
          />
        </div>

        <Button class="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm" @click="openCreateAdminModal">
          <span class="mr-2">🛡️</span> Novo Admin
        </Button>
      </div>
    </div>

    <Card class="shadow-sm border border-slate-200 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-slate-500 uppercase font-bold text-xs">
            <tr>
              <th class="px-6 py-4">Utilizador</th>
              <th class="px-6 py-4">Email</th>
              <th class="px-6 py-4 text-center">Tipo</th>
              <th class="px-6 py-4 text-center">Estado</th>
              <th class="px-6 py-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 bg-white">
            <tr v-if="isLoading" class="animate-pulse">
              <td colspan="5" class="px-6 py-8 text-center text-slate-400">A carregar utilizadores...</td>
            </tr>

            <tr v-else-if="filteredUsers.length === 0">
              <td colspan="5" class="px-6 py-8 text-center text-slate-400">Nenhum utilizador encontrado.</td>
            </tr>

            <tr v-for="user in filteredUsers" :key="user.id" class="hover:bg-slate-50 transition-colors group">

              <td class="px-6 py-4">
                <div class="flex items-center gap-3">
                  <div class="h-9 w-9 rounded-full bg-slate-200 overflow-hidden border">
                    <img
                      :src="getAvatarUrl(user)"
                      class="h-full w-full object-cover"
                      @error="handleImageError"
                    />
                  </div>
                  <div>
                    <div class="font-bold text-slate-800">{{ user.name }}</div>
                    <div class="text-xs text-slate-500">@{{ user.nickname || '---' }}</div>
                  </div>
                </div>
              </td>

              <td class="px-6 py-4 text-slate-600">{{ user.email }}</td>

              <td class="px-6 py-4 text-center">
                <span
                  class="px-2 py-1 rounded-full text-xs font-bold border"
                  :class="user.type === 'A'
                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200'"
                >
                  {{ user.type === 'A' ? 'Admin' : 'Jogador' }}
                </span>
              </td>

              <td class="px-6 py-4 text-center">
                <span
                  class="px-2 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1"
                  :class="user.blocked
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-green-50 text-green-700 border-green-200'"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="user.blocked ? 'bg-red-600' : 'bg-green-600'"></span>
                  {{ user.blocked ? 'Bloqueado' : 'Ativo' }}
                </span>
              </td>

              <td class="px-6 py-4 text-right">
                <div class="flex items-center justify-end gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">

                  <template v-if="user.id !== authStore.user?.id">

                    <Button
                      size="sm"
                      variant="outline"
                      :class="user.blocked ? 'text-green-600 hover:bg-green-50 border-green-200' : 'text-orange-600 hover:bg-orange-50 border-orange-200'"
                      @click="toggleBlockStatus(user)"
                      :title="user.blocked ? 'Desbloquear' : 'Bloquear'"
                    >
                      {{ user.blocked ? '🔓' : '🔒' }}
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      class="text-red-600 hover:bg-red-50 border-red-200"
                      @click="confirmDelete(user)"
                      title="Remover Conta"
                    >
                      🗑️
                    </Button>
                  </template>

                  <span v-else class="text-xs text-slate-400 italic font-medium px-2">
                    (Eu)
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      </Card>

    <div v-if="showCreateModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <Card class="w-full max-w-md bg-white shadow-xl">
        <div class="p-6">
          <h3 class="text-xl font-bold mb-4 flex items-center gap-2">
            <span>🛡️</span> Criar Administrador
          </h3>

          <form @submit.prevent="createAdmin" class="space-y-4">
            <div class="space-y-2">
              <label class="text-sm font-medium">Nome</label>
              <Input v-model="newAdmin.name" required placeholder="Nome do Admin" />
            </div>

            <div class="space-y-2">
              <label class="text-sm font-medium">Email</label>
              <Input v-model="newAdmin.email" type="email" required placeholder="admin@bisca.pt" />
            </div>

            <div class="space-y-2">
              <label class="text-sm font-medium">Password</label>
              <Input v-model="newAdmin.password" type="password" required placeholder="******" />
            </div>

            <div class="space-y-2">
              <label class="text-sm font-medium">Nickname (Opcional)</label>
              <Input v-model="newAdmin.nickname" placeholder="AdminNick" />
            </div>

            <p v-if="createError" class="text-sm text-red-600 font-bold bg-red-50 p-2 rounded">{{ createError }}</p>

            <div class="flex justify-end gap-3 mt-6">
              <Button type="button" variant="ghost" @click="showCreateModal = false">Cancelar</Button>
              <Button type="submit" class="bg-indigo-600 text-white hover:bg-indigo-700" :disabled="isCreating">
                {{ isCreating ? 'A criar...' : 'Criar Conta' }}
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>

    <ConfirmModal
      :is-open="showDeleteModal"
      title="Remover Utilizador?"
      :message="`Tens a certeza que queres remover ${userToDelete?.name}? Se tiver histórico, será apenas desativado (soft-delete).`"
      confirm-text="Sim, remover"
      :is-danger="true"
      @confirm="deleteUser"
      @close="showDeleteModal = false"
    />

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAPIStore } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import ConfirmModal from '@/components/common/ConfirmModal.vue'

const apiStore = useAPIStore()
const authStore = useAuthStore()

const users = ref([])
const isLoading = ref(true)
const searchQuery = ref('')

// Create Admin State
const showCreateModal = ref(false)
const isCreating = ref(false)
const createError = ref('')
const newAdmin = ref({ name: '', email: '', password: '', nickname: '' })

// Delete State
const showDeleteModal = ref(false)
const userToDelete = ref(null)

// --- FETCH DATA ---
const fetchUsers = async () => {
  isLoading.value = true
  try {
    const response = await apiStore.get('users')
    users.value = response.data.data || []
  } catch (error) {
    console.error("Failed to load users", error)
    // Optional: Toast error here
  } finally {
    isLoading.value = false
  }
}

// --- COMPUTED ---
const filteredUsers = computed(() => {
  if (!searchQuery.value) return users.value

  const lowerQuery = searchQuery.value.toLowerCase()
  return users.value.filter(u =>
    u.name.toLowerCase().includes(lowerQuery) ||
    u.email.toLowerCase().includes(lowerQuery) ||
    (u.nickname && u.nickname.toLowerCase().includes(lowerQuery))
  )
})

// --- ACTIONS ---

const toggleBlockStatus = async (user) => {
  try {
    const newStatus = !user.blocked
    // Using PATCH to update partial resource
    await apiStore.patch(`users/${user.id}`, { blocked: newStatus })

    // Optimistic update
    user.blocked = newStatus
  } catch (error) {
    console.error("Error toggling block", error)
    alert("Erro ao alterar estado do utilizador.")
  }
}

const openCreateAdminModal = () => {
  newAdmin.value = { name: '', email: '', password: '', nickname: '' }
  createError.value = ''
  showCreateModal.value = true
}

const createAdmin = async () => {
  isCreating.value = true
  createError.value = ''

  try {
    const payload = {
      ...newAdmin.value,
      type: 'A' // Force type Admin
    }

    const response = await apiStore.post('users', payload)

    // Add to list and close
    users.value.unshift(response.data.data)
    showCreateModal.value = false
    alert("Administrador criado com sucesso.")

  } catch (error) {
    if (error.response?.data?.message) {
      createError.value = error.response.data.message
    } else {
      createError.value = "Erro ao criar administrador."
    }
  } finally {
    isCreating.value = false
  }
}

const confirmDelete = (user) => {
  userToDelete.value = user
  showDeleteModal.value = true
}

const deleteUser = async () => {
  if (!userToDelete.value) return

  try {
    await apiStore.delete(`users/${userToDelete.value.id}`)

    // Remove from list locally
    users.value = users.value.filter(u => u.id !== userToDelete.value.id)

  } catch (error) {
    console.error("Error deleting user", error)
    alert("Erro ao remover utilizador. Verifica se tens permissões.")
  } finally {
    showDeleteModal.value = false
    userToDelete.value = null
  }
}

// --- HELPERS ---
const getAvatarUrl = (user) => {
  if (user.photo_avatar_filename) {
    return `http://localhost:8000/storage/photos/${user.photo_avatar_filename}`
  }
  const name = user.name || 'User'
  return `https://ui-avatars.com/api/?name=${name}&background=random`
}

const handleImageError = (e) => {
  e.target.src = `https://ui-avatars.com/api/?name=User&background=ccc`
}

// Lifecycle
onMounted(() => {
  fetchUsers()
})
</script>
