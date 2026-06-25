<script setup lang="ts">
import { Cpu, Leaf } from '@lucide/vue'

defineProps<{
  activeTab: 'dashboard' | 'hardware'
  loading: boolean
  connected: boolean
}>()

defineEmits<{
  'update:activeTab': [tab: 'dashboard' | 'hardware']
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
          Plants &amp; Locations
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

      <!-- Live connection status indicator -->
      <div class="flex items-center gap-2">
        <div
          class="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors"
          :class="connected
            ? 'border-emerald-300/60 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-400'
            : 'border-card-border bg-panel-bg text-text-muted'"
        >
          <!-- Pulsing green dot when connected -->
          <span
            class="relative flex size-2 shrink-0"
            :class="loading ? 'opacity-50' : ''"
          >
            <span
              v-if="connected"
              class="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-75 animate-ping"
            />
            <span
              class="relative inline-flex size-2 rounded-full"
              :class="connected ? 'bg-emerald-500' : 'bg-text-muted/40'"
            />
          </span>
          <span>{{ connected ? 'Live' : 'Connecting…' }}</span>
        </div>
      </div>
    </div>
  </header>
</template>
