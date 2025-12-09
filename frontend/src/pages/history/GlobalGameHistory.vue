<template>
    <div class="flex min-h-[80vh] justify-center bg-slate-50 p-4 pt-10">
        <Card class="w-full max-w-6xl shadow-lg h-fit border-t-4 border-t-slate-800">
            <CardHeader>
                <div class="flex items-center justify-between">
                    <div>
                        <div class="flex items-center gap-2">
                            <span class="bg-slate-100 text-slate-700 text-xs font-bold px-2 py-1 rounded border border-slate-200 uppercase">Admin</span>
                            <CardTitle class="text-2xl font-bold text-slate-900">Histórico Global de Jogos</CardTitle>
                        </div>
                        <CardDescription>Todos os jogos multiplayer realizados na plataforma.</CardDescription>
                    </div>
                    <Button variant="outline" size="sm" @click="historyStore.fetchAdminHistory" :disabled="historyStore.isLoading">
                        Atualizar
                    </Button>
                </div>
            </CardHeader>

            <CardContent>
                <div v-if="historyStore.isLoading" class="py-12 text-center text-slate-400">
                    <span class="animate-pulse">A carregar dados do sistema...</span>
                </div>

                <div v-else class="relative overflow-x-auto rounded-lg border border-slate-200">
                    <table class="w-full text-sm text-left text-slate-500">
                        <thead class="text-xs text-slate-700 uppercase bg-slate-100 border-b">
                            <tr>
                                <th class="px-6 py-3">Data</th>
                                <th class="px-6 py-3">Tipo</th>
                                <th class="px-6 py-3">Player 1</th>
                                <th class="px-6 py-3">Player 2</th>
                                <th class="px-6 py-3 text-center">Vencedor</th>
                                <th class="px-6 py-3 text-center">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="game in historyStore.adminHistory" :key="game.id" class="bg-white border-b hover:bg-slate-50">
                                <td class="px-6 py-4 whitespace-nowrap">
                                    {{ historyStore.formatDate(game.ended_at) }}
                                </td>
                                <td class="px-6 py-4">
                                    <span class="font-mono font-bold bg-slate-100 px-2 py-1 rounded">
                                        {{ game.type }}
                                    </span>
                                </td>
                                <td class="px-6 py-4">
                                    {{ game.player1?.nickname || '---' }}
                                    <span class="text-xs text-slate-400">({{ game.player1_points }})</span>
                                </td>
                                <td class="px-6 py-4">
                                    {{ game.player2?.nickname || '---' }}
                                    <span class="text-xs text-slate-400">({{ game.player2_points }})</span>
                                </td>
                                <td class="px-6 py-4 text-center font-bold text-green-700">
                                    {{ game.winner?.nickname || 'Empate' }}
                                </td>
                                <td class="px-6 py-4 text-center">
                                    <Button variant="ghost" size="sm" class="h-8 w-8 p-0">
                                        👁️
                                    </Button>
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
import { onMounted } from 'vue'
import { useHistoryStore } from '@/stores/history'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const historyStore = useHistoryStore()

onMounted(() => {
    historyStore.fetchAdminHistory()
})
</script>