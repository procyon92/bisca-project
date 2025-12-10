<template>
    <div class="flex min-h-[80vh] justify-center bg-slate-50 p-4 pt-10">
        <Card class="w-full max-w-5xl shadow-lg h-fit border-t-4 border-t-blue-600">
            <CardHeader>
                <div class="flex items-center justify-between">
                    <div>
                        <CardTitle class="text-2xl font-bold text-slate-900">Histórico de Jogos</CardTitle>
                        <CardDescription>Os teus jogos multiplayer recentes.</CardDescription>
                    </div>
                </div>
            </CardHeader>

            <CardContent>
                <div v-if="historyStore.isLoading" class="py-10 text-center text-slate-500">
                    <span class="animate-pulse">A carregar histórico de jogos...</span>
                </div>

                <div v-else-if="historyStore.playerHistory.length === 0" class="py-10 text-center text-slate-500 bg-slate-100 rounded-lg">
                    <p class="mb-2">Ainda não realizaste nenhum jogo multiplayer.</p>
                    <Button @click="$router.push('/lobby')" variant="outline">Ir para o Lobby</Button>
                </div>

                <div v-else class="relative overflow-x-auto rounded-lg border border-slate-200">
                    <table class="w-full text-sm text-left text-slate-500">
                        <thead class="text-xs text-slate-700 uppercase bg-slate-100 border-b">
                            <tr>
                                <th scope="col" class="px-6 py-3">Data</th>
                                <th scope="col" class="px-6 py-3">Jogo</th>
                                <th scope="col" class="px-6 py-3">Adversário</th>
                                <th scope="col" class="px-6 py-3 text-center">Resultado</th>
                                <th scope="col" class="px-6 py-3 text-center">Pontos</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="game in historyStore.playerHistory" :key="game.id" class="bg-white border-b hover:bg-slate-50 transition-colors">
                                <td class="px-6 py-4">
                                    <div class="font-medium text-slate-900">
                                        {{ historyStore.formatDate(game.ended_at) }}
                                    </div>
                                    <div class="text-xs text-slate-400">
                                        {{ historyStore.formatDuration(game.total_time) }} min
                                    </div>
                                </td>

                                <td class="px-6 py-4">
                                    <span class="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded border border-blue-400">
                                        Bisca de {{ game.type }}
                                    </span>
                                </td>

                                <td class="px-6 py-4">
                                    <div class="flex items-center gap-2">
                                        <div class="h-8 w-8 rounded-full bg-slate-200 overflow-hidden">
                                             <img :src="`https://ui-avatars.com/api/?name=${getOpponentName(game)}&background=random`" class="h-full w-full object-cover">
                                        </div>
                                        <span class="font-medium text-slate-700">
                                            {{ getOpponentName(game) }}
                                        </span>
                                    </div>
                                </td>

                                <td class="px-6 py-4 text-center">
                                    <span v-if="game.winner_user_id === authStore.user?.id" 
                                        class="bg-green-100 text-green-800 text-xs font-bold px-2.5 py-1 rounded-full border border-green-400">
                                        VITÓRIA
                                    </span>
                                    <span v-else 
                                        class="bg-red-100 text-red-800 text-xs font-bold px-2.5 py-1 rounded-full border border-red-400">
                                        DERROTA
                                    </span>
                                </td>

                                <td class="px-6 py-4 text-center font-mono text-base">
                                    <span :class="game.winner_user_id === authStore.user?.id ? 'text-green-600 font-bold' : 'text-slate-500'">
                                        {{ getMyPoints(game) }}
                                    </span>
                                    <span class="text-slate-300 mx-1">|</span>
                                    <span :class="game.winner_user_id !== authStore.user?.id ? 'text-red-600 font-bold' : 'text-slate-500'">
                                        {{ getOpponentPoints(game) }}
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
import { onMounted } from 'vue'
import { useHistoryStore } from '@/stores/history'
import { useAuthStore } from '@/stores/auth'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const historyStore = useHistoryStore()
const authStore = useAuthStore()

onMounted(() => {
    historyStore.fetchPlayerHistory()
})

// Helpers para identificar quem é quem no jogo
const getOpponentName = (game) => {
    const myId = authStore.user?.id
    if (game.player1_user_id === myId) {
        return game.player2 ? game.player2.nickname : 'Desconhecido'
    } else {
        return game.player1 ? game.player1.nickname : 'Desconhecido'
    }
}

const getMyPoints = (game) => {
    const myId = authStore.user?.id
    return (game.player1_user_id === myId) ? game.player1_points : game.player2_points
}

const getOpponentPoints = (game) => {
    const myId = authStore.user?.id
    return (game.player1_user_id === myId) ? game.player2_points : game.player1_points
}
</script>