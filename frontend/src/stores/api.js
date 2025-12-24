import { defineStore } from 'pinia'
import { useAuthStore } from './auth'

export const useAPIStore = defineStore('api', () => {
  const API_BASE_URL = 'http://127.0.0.1:8000/api'

  async function request(method, endpoint, body = null) {
    const authStore = useAuthStore()
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' }
    if (authStore.token) headers['Authorization'] = `Bearer ${authStore.token}`

    const config = { method, headers }
    if (body) config.body = JSON.stringify(body)

    const response = await fetch(`${API_BASE_URL}/${endpoint}`, config)
    if (!response.ok) throw new Error(response.statusText)
    if (response.status === 204) return null
    return await response.json()
  }

  return {
    get: (url) => request('GET', url),
    post: (url, body) => request('POST', url, body),
    put: (url, body) => request('PUT', url, body),
    del: (url) => request('DELETE', url),
  }
})
