<template>

    <div v-if="!authStore.user" class="flex min-h-[80vh] items-center justify-center bg-slate-50">
        <div class="flex flex-col items-center gap-4">
            <div class="animate-spin w-10 h-10 border-4 border-slate-200 border-t-slate-800 rounded-full"></div>
            <p class="text-sm text-slate-500 font-medium">A verificar permissões...</p>
        </div>
    </div>

    <div v-else-if="authStore.user.type === 'A'"
        class="flex min-h-[80vh] items-center justify-center bg-slate-50 p-4 animate-in fade-in zoom-in duration-300">
        <Card class="w-full max-w-md shadow-lg border-t-4 border-t-red-600 text-center p-8">
            <div class="mx-auto bg-red-100 w-20 h-20 rounded-full flex items-center justify-center mb-6">
                <span class="text-4xl font-bold text-red-600">403</span>
            </div>
            <h1 class="text-2xl font-bold text-slate-900 mb-2">Acesso Proibido</h1>
            <p class="text-slate-500 mb-6">
                Os administradores não têm permissão para aceder à loja ou comprar moedas.
            </p>
            <Button @click="$router.push('/')" variant="outline" class="w-full">
                Voltar à Página Inicial
            </Button>
        </Card>
    </div>

    <div v-else class="flex min-h-[80vh] items-center justify-center bg-slate-50 p-4 animate-in fade-in duration-500">
        <Card class="w-full max-w-2xl shadow-xl border-t-4 border-t-yellow-500">

            <CardHeader class="text-center pb-2">
                <div
                    class="mx-auto bg-yellow-100 w-16 h-16 rounded-full flex items-center justify-center mb-4 shadow-sm">
                    <span class="text-4xl">🪙</span>
                </div>
                <CardTitle class="text-3xl font-bold text-slate-900">Loja de Moedas</CardTitle>
                <CardDescription>
                    Carrega a tua conta para jogares online. <br>
                    <span class="font-bold text-yellow-600">Taxa: 1€ = 10 Moedas</span>
                </CardDescription>
            </CardHeader>

            <CardContent class="space-y-8 pt-6">

                <div class="space-y-3">
                    <Label class="text-sm font-bold text-slate-500 uppercase tracking-wider">1. Escolhe o
                        Montante</Label>

                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <button v-for="pkg in packages" :key="pkg.euros" @click="selectPackage(pkg.euros)"
                            class="relative flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all hover:shadow-md"
                            :class="amountEuro === pkg.euros
                                ? 'border-yellow-500 bg-yellow-50 ring-1 ring-yellow-500'
                                : 'border-slate-200 bg-white hover:border-yellow-300'">
                            <span class="text-2xl font-bold text-slate-800">{{ pkg.coins }}</span>
                            <span class="text-xs font-semibold text-yellow-600 uppercase">Moedas</span>
                            <div class="mt-2 bg-slate-900 text-white text-xs px-2 py-1 rounded font-bold">
                                {{ pkg.euros }} €
                            </div>
                        </button>
                    </div>

                    <div class="mt-4 flex items-center gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div class="flex-1">
                            <Label for="custom-amount" class="text-xs text-slate-500">Outro valor (€)</Label>
                            <Input id="custom-amount" type="number" min="1" max="100" v-model="amountEuro"
                                class="bg-white text-lg font-bold" placeholder="Ex: 15" />
                        </div>
                        <div class="text-right">
                            <p class="text-sm text-slate-500">Vais receber:</p>
                            <p class="text-2xl font-bold text-yellow-600">{{ coinsReceived }} Moedas</p>
                        </div>
                    </div>
                </div>

                <div class="space-y-3">
                    <Label class="text-sm font-bold text-slate-500 uppercase tracking-wider">2. Método de
                        Pagamento</Label>

                    <div class="flex flex-wrap gap-3">
                        <button v-for="method in paymentMethods" :key="method.key" @click="selectedMethod = method.key"
                            class="flex items-center gap-2 px-4 py-3 rounded-lg border font-semibold text-sm transition-all"
                            :class="selectedMethod === method.key
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'">
                            <span>{{ method.icon }}</span>
                            {{ method.label }}
                        </button>
                    </div>
                </div>

                <div
                    class="space-y-3 p-4 bg-indigo-50/50 border border-indigo-100 rounded-lg animate-in fade-in slide-in-from-top-2">
                    <Label for="reference" class="text-sm font-bold text-indigo-900">
                        {{ referenceLabel }}
                    </Label>

                    <Input id="reference" v-model="paymentReference" :placeholder="referencePlaceholder"
                        class="bg-white border-indigo-200 focus:border-indigo-500" />
                    <p class="text-xs text-slate-500">
                        {{ referenceHint }}
                    </p>
                </div>

                <div v-if="errorMessage"
                    class="p-3 bg-red-50 text-red-600 text-sm font-bold rounded text-center border border-red-200">
                    {{ errorMessage }}
                </div>

            </CardContent>

            <CardFooter class="flex flex-col gap-4 border-t p-6 bg-slate-50 rounded-b-lg">
                <div class="flex justify-between w-full text-lg">
                    <span class="text-slate-500">Total a pagar:</span>
                    <span class="font-bold text-slate-900">{{ amountEuro }} €</span>
                </div>

                <Button class="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold h-12 text-lg shadow-lg"
                    :disabled="isLoading || amountEuro < 1 || !paymentReference" @click="handlePurchase">
                    <span v-if="isLoading">A processar pagamento...</span>
                    <span v-else>Comprar {{ coinsReceived }} Moedas</span>
                </Button>
            </CardFooter>
        </Card>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// UI Components
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const router = useRouter()
const authStore = useAuthStore()

// --- ESTADO ---
const amountEuro = ref(3)
const selectedMethod = ref('MBWAY')
const paymentReference = ref('')
const isLoading = ref(false)
const errorMessage = ref('')

// --- CONFIGURAÇÃO ---
const packages = [
    { euros: 3, coins: 30 },
    { euros: 5, coins: 50 },
    { euros: 10, coins: 100 },
    { euros: 20, coins: 200 },
]

const paymentMethods = [
    { key: 'MBWAY', label: 'MBWAY', icon: '📱' },
    { key: 'VISA', label: 'Visa', icon: '💳' },
    { key: 'PAYPAL', label: 'PayPal', icon: '🅿️' },
    { key: 'MB', label: 'Multibanco', icon: '🏧' },
    { key: 'IBAN', label: 'Transferência', icon: '🏦' },
]

// --- RECUPERAÇÃO DE SESSÃO (Para evitar o piscar) ---
onMounted(() => {
    // Se por acaso o user for null ao entrar (F5), tenta recuperar logo do disco
    if (!authStore.user && localStorage.getItem('user')) {
        try {
            authStore.user = JSON.parse(localStorage.getItem('user'))
        } catch (e) { }
    }
})

// --- LÓGICA COMPUTADA ---
const coinsReceived = computed(() => (parseInt(amountEuro.value) || 0) * 10)

const referenceLabel = computed(() => {
    switch (selectedMethod.value) {
        case 'MBWAY': return 'Número de Telemóvel'
        case 'VISA': return 'Número do Cartão de Crédito'
        case 'PAYPAL': return 'Email da conta PayPal'
        case 'MB': return 'Referência Multibanco'
        case 'IBAN': return 'IBAN'
        default: return 'Referência'
    }
})

const referencePlaceholder = computed(() => {
    switch (selectedMethod.value) {
        case 'MBWAY': return '912345678'
        case 'VISA': return '4234123412341234'
        case 'PAYPAL': return 'exemplo@email.com'
        case 'IBAN': return 'PT50...'
        default: return ''
    }
})

const referenceHint = computed(() => {
    switch (selectedMethod.value) {
        case 'MBWAY': return 'Deve começar por 9 e ter 9 dígitos.'
        case 'VISA': return 'Deve começar por 4 e ter 16 dígitos.'
        default: return 'Insere os dados válidos para a simulação.'
    }
})

// --- AÇÕES ---
const selectPackage = (value) => { amountEuro.value = value }

const handlePurchase = async () => {
    isLoading.value = true
    errorMessage.value = ''

    try {
        const payload = {
            type: selectedMethod.value,
            reference: paymentReference.value,
            value: parseInt(amountEuro.value)
        }

        const response = await axios.post('http://localhost:8000/api/transactions', payload)

        if (response.data.user) {
            authStore.user = response.data.user
        }

        alert(`Sucesso! Compraste ${coinsReceived.value} moedas.`)
        router.push('/')

    } catch (error) {
        console.error(error)
        if (error.response && error.response.data.message) {
            errorMessage.value = error.response.data.message
        } else {
            errorMessage.value = 'Ocorreu um erro ao processar o pagamento.'
        }
    } finally {
        isLoading.value = false
    }
}
</script>