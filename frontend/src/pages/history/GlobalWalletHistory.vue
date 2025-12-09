<template>

    <div v-if="isLoadingAuth" class="flex min-h-[80vh] items-center justify-center bg-slate-50">
        <div class="flex flex-col items-center gap-4">
            <div class="animate-spin w-10 h-10 border-4 border-slate-200 border-t-slate-800 rounded-full"></div>
            <p class="text-sm text-slate-500 font-medium">A carregar permissões...</p>
        </div>
    </div>

    <div v-else-if="authStore.user && authStore.user.type !== 'A'"
        class="flex min-h-[80vh] items-center justify-center bg-slate-50 p-4">
        <Card class="w-full max-w-md shadow-lg border-t-4 border-t-red-600 text-center p-8">
            <div class="mx-auto bg-red-100 w-20 h-20 rounded-full flex items-center justify-center mb-6">
                <span class="text-4xl font-bold text-red-600">403</span>
            </div>
            <h1 class="text-2xl font-bold text-slate-900 mb-2">Acesso Reservado</h1>
            <p class="text-slate-500 mb-6">
                Apenas administradores podem consultar o histórico global.
            </p>
            <Button @click="$router.push('/')" variant="outline" class="w-full">
                Voltar à Página Inicial
            </Button>
        </Card>
    </div>

    <div v-else-if="authStore.user && authStore.user.type === 'A'"
        class="flex min-h-[80vh] justify-center bg-slate-50 p-4 pt-10 animate-in fade-in duration-500">
        <Card class="w-full max-w-6xl shadow-lg h-fit border-t-4 border-t-red-600">

            <CardHeader>
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2">
                        <span
                            class="bg-red-100 text-red-700 text-xs font-bold px-2 py-1 rounded border border-red-200 uppercase">Admin</span>
                        <CardTitle class="text-2xl font-bold text-slate-900">Histórico Global</CardTitle>
                    </div>
                    <Button variant="ghost" size="sm" @click="fetchGlobalTransactions" :disabled="isLoadingData">
                        🔄 Atualizar
                    </Button>
                </div>
                <CardDescription>Visualizar movimentos financeiros de todos os jogadores.</CardDescription>
            </CardHeader>

            <CardContent>
                <div class="relative overflow-x-auto rounded-lg border border-slate-200">
                    <table class="w-full text-sm text-left text-slate-500">
                        <thead class="text-xs text-slate-700 uppercase bg-slate-100 border-b">
                            <tr>
                                <th scope="col" class="px-6 py-3 w-1/5">Data</th>
                                <th scope="col" class="px-6 py-3 w-1/3">Jogador</th>
                                <th scope="col" class="px-6 py-3 w-1/4">Tipo</th>
                                <th scope="col" class="px-6 py-3 text-right">Valor</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-if="isLoadingData" class="bg-white border-b">
                                <td colspan="4" class="px-6 py-12 text-center text-slate-400">
                                    <span class="animate-pulse">A carregar dados do sistema...</span>
                                </td>
                            </tr>

                            <tr v-else-if="transactions.length === 0" class="bg-white border-b">
                                <td colspan="4" class="px-6 py-12 text-center text-slate-400">
                                    Não existem movimentos registados.
                                </td>
                            </tr>

                            <tr v-else v-for="t in transactions" :key="t.id"
                                class="bg-white border-b hover:bg-slate-50 transition-colors">
                                <td class="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
                                    <div>{{ new Date(t.transaction_datetime).toLocaleDateString('pt-PT') }}</div>
                                    <div>{{ new Date(t.transaction_datetime).toLocaleTimeString('pt-PT', {
                                        hour:
                                        '2-digit', minute:'2-digit'}) }}</div>
                                </td>
                                <td class="px-6 py-4 font-medium text-slate-900">
                                    <div class="flex items-center gap-3">
                                        <div
                                            class="h-8 w-8 rounded-full overflow-hidden border bg-slate-100 flex-shrink-0">
                                            <img :src="t.user?.photo_avatar_filename ? `http://localhost:8000/storage/photos/${t.user.photo_avatar_filename}` : `https://ui-avatars.com/api/?name=${t.user?.name || 'U'}&background=random`"
                                                class="h-full w-full object-cover">
                                        </div>
                                        <div class="flex flex-col">
                                            <span class="text-sm font-bold">{{ t.user?.name || 'Removido' }}</span>
                                            <span class="text-xs text-slate-400"
                                                v-if="t.user?.nickname && t.user.nickname !== 'null'">@{{
                                                t.user.nickname }}</span>
                                        </div>
                                    </div>
                                </td>
                                <td class="px-6 py-4">
                                    <span
                                        class="px-2.5 py-1 rounded-full text-xs font-bold border bg-slate-100 text-slate-700 whitespace-nowrap">
                                        {{ formatTypeName(t.transaction_type?.name) }}
                                    </span>
                                </td>
                                <td class="px-6 py-4 text-right">
                                    <span class="font-bold text-base"
                                        :class="t.coins > 0 ? 'text-green-600' : 'text-red-600'">
                                        {{ t.coins > 0 ? '+' : '' }}{{ t.coins }}
                                    </span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </CardContent>
        </Card>
    </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const authStore = useAuthStore()
const transactions = ref([])
const isLoadingData = ref(false)
const isLoadingAuth = ref(true)

const formatTypeName = (type) => {
    const map = {
        'bonus': 'Bónus Inicial',
        'purchase': 'Compra Loja',
        'game_entry': 'Entrada Jogo',
        'game_win': 'Vitória',
        'game_draw': 'Empate'
    }
    return map[type] || type
}

const fetchGlobalTransactions = async () => {
    isLoadingData.value = true
    const token = localStorage.getItem('token')
    if (token) axios.defaults.headers.common['Authorization'] = 'Bearer ' + token

    try {
        const response = await axios.get('http://localhost:8000/api/admin/transactions')
        transactions.value = response.data
    } catch (error) {
        console.error('Erro:', error)
    } finally {
        isLoadingData.value = false
    }
}

onMounted(() => {
    // 1. Tentar recuperar user
    if (!authStore.user && localStorage.getItem('user')) {
        try {
            authStore.user = JSON.parse(localStorage.getItem('user'))
        } catch (e) { }
    }

    // 2. Espera um pouco antes de mostrar a UI para garantir que o user carregou
    setTimeout(() => {
        isLoadingAuth.value = false
    }, 200)
})

// Dispara o pedido se for Admin
watch(
    () => authStore.user,
    (user) => {
        if (user?.type === 'A') {
            fetchGlobalTransactions()
        }
    },
    { immediate: true }
)
</script>