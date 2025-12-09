<template>
    <div class="flex min-h-[80vh] justify-center bg-slate-50 p-4 pt-10">
        <Card class="w-full max-w-4xl shadow-lg h-fit border-t-4 border-t-yellow-500">

            <CardHeader>
                <div class="flex items-center justify-between">
                    <div>
                        <CardTitle class="text-2xl font-bold text-slate-900">Histórico de Movimentos</CardTitle>
                        <CardDescription>Consulta o extrato de todas as tuas moedas.</CardDescription>
                    </div>
                    <div class="bg-yellow-100 px-4 py-2 rounded-full border border-yellow-300 shadow-sm">
                        <span class="text-sm font-bold text-yellow-800 uppercase mr-2">Saldo Atual</span>
                        <span class="text-2xl font-bold text-yellow-900">{{ authStore.user?.coins_balance ?? 0 }}
                            💰</span>
                    </div>
                </div>
            </CardHeader>

            <CardContent>
                <div class="relative overflow-x-auto rounded-lg border border-slate-200">
                    <table class="w-full text-sm text-left text-slate-500">
                        <thead class="text-xs text-slate-700 uppercase bg-slate-100 border-b">
                            <tr>
                                <th scope="col" class="px-6 py-3 w-1/4">Data</th>
                                <th scope="col" class="px-6 py-3 w-1/2">Descrição</th>
                                <th scope="col" class="px-6 py-3 text-right w-1/4">Valor</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-if="isLoading" class="bg-white border-b">
                                <td colspan="3" class="px-6 py-8 text-center text-slate-400">
                                    <span class="animate-pulse">A carregar movimentos...</span>
                                </td>
                            </tr>

                            <tr v-else-if="transactions.length === 0" class="bg-white border-b">
                                <td colspan="3" class="px-6 py-8 text-center text-slate-400">
                                    Ainda não tens movimentos na tua conta.
                                </td>
                            </tr>

                            <tr v-else v-for="t in transactions" :key="t.id"
                                class="bg-white border-b hover:bg-slate-50 transition-colors">

                                <td class="px-6 py-4 whitespace-nowrap">
                                    <div class="font-medium text-slate-900">
                                        {{ new Date(t.transaction_datetime).toLocaleDateString('pt-PT') }}
                                    </div>
                                    <div class="text-xs text-slate-400">
                                        {{ new Date(t.transaction_datetime).toLocaleTimeString('pt-PT', {
                                            hour:
                                        '2-digit', minute:'2-digit'}) }}
                                    </div>
                                </td>

                                <td class="px-6 py-4">
                                    <span class="px-2.5 py-1 rounded-full text-xs font-bold border"
                                        :class="getTypeStyle(t.transaction_type?.name)">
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

            <CardFooter class="pt-6 border-t bg-slate-50 rounded-b-lg">
                <Button variant="outline" @click="$router.push('/profile')" class="flex gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m15 18-6-6 6-6" />
                    </svg>
                    Voltar ao Perfil
                </Button>
            </CardFooter>
        </Card>
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const authStore = useAuthStore()
const transactions = ref([])
const isLoading = ref(true)

// Buscar dados à API (A rota já filtra pelo user logado)
const fetchTransactions = async () => {
    try {
        const response = await axios.get('http://localhost:8000/api/transactions')
        transactions.value = response.data
    } catch (error) {
        console.error('Erro ao buscar histórico:', error)
    } finally {
        isLoading.value = false
    }
}

// Formatação amigável dos nomes técnicos da BD
const formatTypeName = (type) => {
    if (!type) return 'Movimento'
    const map = {
        'bonus': '🎁 Bónus de Boas-vindas',
        'purchase': '🛒 Compra na Loja',
        'game_entry': '🎫 Entrada em Jogo',
        'game_win': '🏆 Prémio de Vitória',
        'game_draw': '🤝 Reembolso (Empate)',
        'game_draw_refund': '🤝 Reembolso (Empate)'
    }
    return map[type] || type.toUpperCase()
}

// Estilos visuais (Badges)
const getTypeStyle = (type) => {
    switch (type) {
        case 'bonus': return 'bg-purple-100 text-purple-700 border-purple-200'
        case 'purchase': return 'bg-blue-100 text-blue-700 border-blue-200'
        case 'game_win': return 'bg-green-100 text-green-700 border-green-200'
        case 'game_entry': return 'bg-orange-100 text-orange-700 border-orange-200'
        case 'game_draw': return 'bg-slate-100 text-slate-700 border-slate-200'
        default: return 'bg-gray-100 text-gray-700 border-gray-200'
    }
}

onMounted(() => {
    fetchTransactions()
})
</script>