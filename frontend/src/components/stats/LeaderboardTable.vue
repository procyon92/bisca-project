<template>
  <div class="w-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

    <div v-if="isLoading" class="p-8 flex flex-col items-center justify-center text-slate-400">
      <div class="animate-spin h-8 w-8 border-4 border-indigo-100 border-t-indigo-600 rounded-full mb-3"></div>
      <p class="text-sm font-medium animate-pulse">A carregar ranking...</p>
    </div>

    <div v-else-if="items.length === 0" class="p-8 text-center text-slate-400">
      <span class="text-4xl block mb-2">📉</span>
      <p class="text-sm">Sem dados para mostrar.</p>
    </div>

    <div v-else class="overflow-x-auto">
      <table class="w-full text-left border-collapse">

        <thead class="bg-slate-50 text-slate-500 uppercase text-xs font-bold tracking-wider border-b border-slate-100">
          <tr>
            <th class="px-4 py-3 text-center w-16">#</th>
            <th class="px-4 py-3">Jogador</th>
            <th class="px-4 py-3 text-right">{{ label }}</th>
          </tr>
        </thead>

        <tbody class="divide-y divide-slate-50">
          <tr
            v-for="(item, index) in items"
            :key="item.id || index"
            class="hover:bg-slate-50/80 transition-colors group"
            :class="{
              'bg-yellow-50/40': index === 0,
              'bg-slate-50/40': index === 1,
              'bg-orange-50/40': index === 2
            }"
          >
            <td class="px-4 py-3 text-center">
              <div v-if="index === 0" class="text-2xl filter drop-shadow-sm transform group-hover:scale-110 transition-transform">🥇</div>
              <div v-else-if="index === 1" class="text-2xl filter drop-shadow-sm">🥈</div>
              <div v-else-if="index === 2" class="text-2xl filter drop-shadow-sm">🥉</div>
              <div v-else class="text-slate-400 font-bold text-sm">#{{ index + 1 }}</div>
            </td>

            <td class="px-4 py-3">
              <div class="flex items-center gap-3">
                <div class="h-8 w-8 rounded-full bg-slate-200 border border-slate-200 overflow-hidden shrink-0">
                  <img
                    :src="getAvatarUrl(item)"
                    class="w-full h-full object-cover"
                    @error="handleImageError"
                  >
                </div>

                <div class="flex flex-col">
                  <span class="font-bold text-slate-700 text-sm truncate max-w-[150px] sm:max-w-xs">
                    {{ item.nickname || 'Anónimo' }}
                  </span>
                  <span v-if="index === 0" class="text-[10px] text-yellow-600 font-bold leading-none">
                    Campeão
                  </span>
                </div>
              </div>
            </td>

            <td class="px-4 py-3 text-right">
              <span class="font-mono font-bold text-slate-800 text-lg">
                {{ formatValue(getItemValue(item)) }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  items: {
    type: Array,
    default: () => []
  },
  isLoading: {
    type: Boolean,
    default: false
  },
  label: {
    type: String,
    default: 'Pontos'
  },
  // Chave do objeto onde está o valor (ex: 'total_wins' ou 'total_coins')
  valueKey: {
    type: String,
    required: true
  },
  // Tipo de formatação ('number', 'coins')
  type: {
    type: String,
    default: 'number'
  }
})

// Helpers
const getItemValue = (item) => {
  return item[props.valueKey] ?? 0
}

const formatValue = (val) => {
  if (props.type === 'coins') return `${val} 💰`
  return val
}

const getAvatarUrl = (user) => {
  if (user.photo_avatar_filename) {
    return `http://localhost:8000/storage/photos/${user.photo_avatar_filename}`
  }
  const name = user.nickname || 'User'
  return `https://ui-avatars.com/api/?name=${name}&background=random&size=64`
}

const handleImageError = (e) => {
  e.target.src = `https://ui-avatars.com/api/?name=User&background=ccc&size=64`
}
</script>
