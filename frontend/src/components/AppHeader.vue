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
  <header class="border-b border-card-border bg-card-bg shadow-sm sticky top-0 z-40">
    <div class="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
      <div class="flex items-center gap-3">
        <div class="flex size-10 items-center justify-center rounded-xl bg-brand text-white shadow-md shadow-brand/20">
          <Leaf class="size-5" aria-hidden="true" />
        </div>
        <div>
          <h1 class="text-xl font-bold tracking-tight text-text-primary">Plantage</h1>
          <p class="text-xs font-semibold text-text-muted">Live IoT Plant Monitor</p>
        </div>
      </div>

      <div class="flex items-center gap-2 bg-panel-bg p-1 rounded-xl border border-panel-border">
        <button
          class="flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer"
          :class="activeTab === 'dashboard' ? 'bg-card-bg text-brand shadow-sm' : 'text-text-secondary hover:text-text-primary'"
          type="button"
          @click="$emit('update:activeTab', 'dashboard')"
        >
          <Leaf class="size-4" />
          Plants & Locations
        </button>
        <button
          class="flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer"
          :class="activeTab === 'hardware' ? 'bg-card-bg text-brand shadow-sm' : 'text-text-secondary hover:text-text-primary'"
          type="button"
          @click="$emit('update:activeTab', 'hardware')"
        >
          <Cpu class="size-4" />
          Metric Devices
        </button>
      </div>

      <div class="flex items-center gap-2">
        <button
          class="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-card-border bg-card-bg px-4 text-sm font-semibold text-text-secondary hover:bg-panel-bg hover:text-text-primary active:bg-panel-bg/80 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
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
