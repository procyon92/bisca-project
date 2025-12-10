<template>
    <div class="flex min-h-[80vh] justify-center bg-slate-50 p-4 pt-10">
        <Card class="w-full max-w-2xl shadow-xl h-fit border-t-4 border-t-yellow-500">
            <CardHeader class="text-center">
                <div class="mx-auto bg-yellow-100 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                    <span class="text-3xl">🏆</span>
                </div>
                <CardTitle class="text-3xl font-bold text-slate-900">Top Jogadores</CardTitle>
                <CardDescription>Os mestres da Bisca ordenados por número de vitórias.</CardDescription>
            </CardHeader>

            <CardContent>
                <div v-if="historyStore.isLoading" class="py-12 text-center text-slate-400">
                    <span class="animate-pulse">A carregar ranking...</span>
                </div>

                <div v-else class="relative overflow-hidden rounded-lg border border-slate-200">
                    <table class="w-full text-sm text-left">
                        <thead class="text-xs text-slate-700 uppercase bg-slate-100">
                            <tr>
                                <th class="px-6 py-3 text-center w-16">Rank</th>
                                <th class="px-6 py-3">Jogador</th>
                                <th class="px-6 py-3 text-right">Vitórias</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(player, index) in historyStore.globalLeaderboard" :key="index"
                                class="bg-white border-b hover:bg-yellow-50 transition-colors"
                                :class="{ 'bg-yellow-50/50': index < 3 }">
                                
                                <td class="px-6 py-4 text-center font-bold text-slate-700">
                                    <span v-if="index === 0" class="text-2xl">🥇</span>
                                    <span v-else-if="index === 1" class="text-2xl">🥈</span>
                                    <span v-else-if="index === 2" class="text-2xl">🥉</span>
                                    <span v-else>#{{ index + 1 }}</span>
                                </td>

                                <td class="px-6 py-4 font-medium text-slate-900 flex items-center gap-3">
                                    <div class="h-8 w-8 rounded-full bg-slate-200 overflow-hidden border">
                                        <img :src="`https://ui-avatars.com/api/?name=${player.nickname}&background=random`" class="w-full h-full object-cover">
                                    </div>
                                    {{ player.nickname }}
                                </td>

                                <td class="px-6 py-4 text-right">
                                    <span class="text-lg font-bold text-slate-800">{{ player.wins }}</span>
                                    <span class="text-xs text-slate-400 ml-1">jogos</span>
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

const historyStore = useHistoryStore()

onMounted(() => {
    historyStore.fetchGlobalLeaderboard()
})
</script>