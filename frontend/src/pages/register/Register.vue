<template>
  <div class="flex min-h-screen justify-center bg-slate-100 pt-16 px-4 pb-12">
    <Card class="w-full max-w-md shadow-lg border-t-4 border-t-green-600 h-fit">
      <CardHeader class="space-y-1">
        <CardTitle class="text-2xl font-bold text-center text-slate-800">Cria a tua conta</CardTitle>
        <CardDescription class="text-center">
          Preenche os dados para receberes <span class="font-bold text-green-600">10 moedas</span> de bónus!
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form @submit.prevent="handleRegister" class="space-y-4">
          
          <div class="space-y-2">
            <Label for="name">Nome Completo</Label>
            <Input id="name" type="text" v-model="formData.name" placeholder="O teu nome" required class="bg-slate-50" />
          </div>

          <div class="space-y-2">
            <Label for="nickname">Nickname</Label>
            <Input id="nickname" type="text" v-model="formData.nickname" placeholder="Nome no jogo" required class="bg-slate-50" />
          </div>

          <div class="space-y-2">
            <Label for="photo">Foto de Perfil (Opcional)</Label>
            <Input id="photo" type="file" accept="image/*" @change="handleFileChange" 
              class="bg-slate-50 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100" />
          </div>

          <div class="space-y-2">
            <Label for="email">Email</Label>
            <Input id="email" type="email" v-model="formData.email" placeholder="exemplo@email.com" required class="bg-slate-50" />
          </div>

          <div class="space-y-2">
            <Label for="password">Password</Label>
            <Input id="password" type="password" v-model="formData.password" required class="bg-slate-50" />
          </div>

          <div v-if="errorMessage" class="p-3 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-md">
            ⚠️ {{ errorMessage }}
          </div>

          <Button type="submit" class="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-5" :disabled="isLoading">
            <span v-if="isLoading">A criar conta...</span>
            <span v-else>Criar Conta</span>
          </Button>

        </form>
      </CardContent>
      <CardFooter class="justify-center border-t p-6 bg-slate-50 rounded-b-lg">
        <p class="text-xs text-slate-500">
          Já tens conta? <router-link to="/login" class="font-semibold text-indigo-600">Entra aqui</router-link>
        </p>
      </CardFooter>
    </Card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
// ... imports dos componentes UI ...
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

const router = useRouter()
const isLoading = ref(false)
const errorMessage = ref('')
const photoFile = ref(null) // Variável para guardar o ficheiro

const formData = ref({
  name: '',
  nickname: '',
  email: '',
  password: ''
})

// Função para capturar o ficheiro quando o utilizador escolhe um
const handleFileChange = (event) => {
  photoFile.value = event.target.files[0]
}

const handleRegister = async () => {
  isLoading.value = true
  errorMessage.value = ''

  try {
    // CRUCIAL: Criar um objeto FormData para enviar ficheiros
    const dataToSend = new FormData()
    dataToSend.append('name', formData.value.name)
    dataToSend.append('nickname', formData.value.nickname)
    dataToSend.append('email', formData.value.email)
    dataToSend.append('password', formData.value.password)
    
    // Só anexa a foto se o utilizador tiver escolhido uma
    if (photoFile.value) {
      dataToSend.append('photo', photoFile.value)
    }

    // Nota: Quando se usa FormData, o browser define o Content-Type automaticamente
    const response = await axios.post('http://localhost:8000/api/register', dataToSend)
    
    console.log('Utilizador criado:', response.data)
    alert('Conta criada com sucesso! Ganhaste 10 moedas.')
    router.push('/login')

  } catch (error) {
    if (error.response && error.response.status === 422) {
      const errors = error.response.data.errors
      const firstError = Object.values(errors)[0][0]
      errorMessage.value = firstError
    } else {
      errorMessage.value = 'Ocorreu um erro ao registar.'
    }
  } finally {
    isLoading.value = false
  }
}
</script>