<script setup lang="ts">
import { Cpu, Leaf, RefreshCw } from '@lucide/vue'

defineProps<{
  activeTab: 'dashboard' | 'hardware'
  loading: boolean
}>()

defineEmits<{
  'update:activeTab': [tab: 'dashboard' | 'hardware']
  refresh: []
}>()
</script>

<template>
  <header class="border-b border-[#cbd5c4] bg-white shadow-sm sticky top-0 z-40">
    <div class="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
      <div class="flex items-center gap-3">
        <div class="flex size-10 items-center justify-center rounded-xl bg-[#2d6a4f] text-white shadow-md shadow-emerald-700/20">
          <Leaf class="size-5" aria-hidden="true" />
        </div>
        <div>
          <h1 class="text-xl font-bold tracking-tight text-stone-800">Plantage</h1>
          <p class="text-xs font-semibold text-stone-500">Live IoT Plant Monitor</p>
        </div>
      </div>

      <div class="flex items-center gap-2 bg-[#f4f6f3] p-1 rounded-xl border border-stone-200">
        <button
          class="flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer"
          :class="activeTab === 'dashboard' ? 'bg-white text-[#2d6a4f] shadow-sm' : 'text-stone-600 hover:text-stone-900'"
          type="button"
          @click="$emit('update:activeTab', 'dashboard')"
        >
          <Leaf class="size-4" />
          Plants & Locations
        </button>
        <button
          class="flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer"
          :class="activeTab === 'hardware' ? 'bg-white text-[#2d6a4f] shadow-sm' : 'text-stone-600 hover:text-stone-900'"
          type="button"
          @click="$emit('update:activeTab', 'hardware')"
        >
          <Cpu class="size-4" />
          Metric Devices
        </button>
      </div>

      <div class="flex items-center gap-2">
        <button
          class="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#cbd5c4] bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-[#f4f6f3] active:bg-stone-100 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
          type="button"
          :disabled="loading"
          @click="$emit('refresh')"
        >
          <RefreshCw class="size-4" :class="{ 'animate-spin': loading }" aria-hidden="true" />
          Refresh
        </button>
      </div>
    </div>
  </header>
</template>
