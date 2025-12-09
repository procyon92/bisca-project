<template>
    <Card class="w-full shadow-sm border-slate-200">
        <CardHeader>
            <CardTitle class="text-lg font-bold">As Minhas Estatísticas</CardTitle>
            <CardDescription>Resumo da tua performance em jogos multiplayer.</CardDescription>
        </CardHeader>
        <CardContent>
            <div v-if="!historyStore.personalStats" class="text-center py-4 text-slate-400 animate-pulse">
                A carregar dados...
            </div>
            
            <div v-else class="grid grid-cols-3 gap-4 text-center">
                <div class="p-4 bg-green-50 rounded-lg border border-green-100">
                    <div class="text-3xl font-bold text-green-700 mb-1">
                        {{ historyStore.personalStats.total_wins }}
                    </div>
                    <div class="text-xs font-bold text-green-800 uppercase tracking-wide">Vitórias</div>
                </div>

                <div class="p-4 bg-blue-50 rounded-lg border border-blue-100">
                    <div class="text-3xl font-bold text-blue-700 mb-1">
                        {{ historyStore.personalStats.total_capotes }}
                    </div>
                    <div class="text-xs font-bold text-blue-800 uppercase tracking-wide">Capotes</div>
                </div>

                <div class="p-4 bg-purple-50 rounded-lg border border-purple-100">
                    <div class="text-3xl font-bold text-purple-700 mb-1">
                        {{ historyStore.personalStats.total_bandeiras }}
                    </div>
                    <div class="text-xs font-bold text-purple-800 uppercase tracking-wide">Bandeiras</div>
                </div>
            </div>
        </CardContent>
    </Card>
</template>

<script setup>
import { onMounted } from 'vue'
import { useHistoryStore } from '@/stores/history'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'

const historyStore = useHistoryStore()

onMounted(() => {
    historyStore.fetchPersonalStats()
})
</script>