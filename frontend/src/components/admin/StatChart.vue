<template>
  <div class="w-full bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col h-full">

    <div class="mb-6 flex items-center justify-between">
      <div>
        <h3 class="text-lg font-bold text-slate-800">{{ title }}</h3>
        <p v-if="subtitle" class="text-sm text-slate-500">{{ subtitle }}</p>
      </div>
      <slot name="actions"></slot>
    </div>

    <div class="relative flex-1 min-h-[300px] w-full">
      <div v-if="isLoading" class="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
        <div class="animate-spin h-8 w-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full"></div>
      </div>

      <div v-else-if="isEmpty" class="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
        <span class="text-4xl mb-2">📊</span>
        <p class="text-sm">Sem dados para mostrar.</p>
      </div>

      <Bar v-if="type === 'bar'" :data="chartData" :options="computedOptions" />
      <Line v-else-if="type === 'line'" :data="chartData" :options="computedOptions" />
      <Doughnut v-else-if="type === 'doughnut'" :data="chartData" :options="computedOptions" />
    </div>

  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Filler
} from 'chart.js'
import { Bar, Line, Doughnut } from 'vue-chartjs'

// Registar componentes do Chart.js globalmente para este componente
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  ArcElement,
  Filler
)

const props = defineProps({
  type: {
    type: String,
    default: 'bar', // 'bar', 'line', ou 'doughnut'
    validator: (value) => ['bar', 'line', 'doughnut'].includes(value)
  },
  title: {
    type: String,
    default: 'Estatística'
  },
  subtitle: {
    type: String,
    default: ''
  },
  labels: {
    type: Array,
    default: () => []
  },
  datasets: {
    type: Array,
    default: () => []
  },
  isLoading: {
    type: Boolean,
    default: false
  }
})

// Verifica se há dados reais para mostrar
const isEmpty = computed(() => {
  return !props.datasets || props.datasets.length === 0 || props.datasets.every(ds => ds.data.length === 0)
})

// Estrutura de dados reativa para o Chart.js
const chartData = computed(() => ({
  labels: props.labels,
  datasets: props.datasets
}))

// Opções de configuração (Estilo consistente)
const computedOptions = computed(() => {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          padding: 20,
          font: { family: "'Inter', sans-serif", size: 12 }
        }
      },
      tooltip: {
        backgroundColor: '#1e293b',
        padding: 12,
        cornerRadius: 8,
        titleFont: { family: "'Inter', sans-serif", size: 13, weight: 'bold' },
        bodyFont: { family: "'Inter', sans-serif", size: 12 }
      }
    },
    scales: props.type === 'doughnut' ? {} : {
      y: {
        beginAtZero: true,
        grid: { color: '#f1f5f9' },
        ticks: { font: { size: 11 }, color: '#64748b' }
      },
      x: {
        grid: { display: false },
        ticks: { font: { size: 11 }, color: '#64748b' }
      }
    },
    elements: {
      line: { tension: 0.3 }, // Curvas suaves para gráficos de linha
      bar: { borderRadius: 4 } // Cantos arredondados para barras
    }
  }
})
</script>
