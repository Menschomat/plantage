<script setup lang="ts">
import { AlertTriangle, Check, X } from '@lucide/vue'

defineProps<{
  kind: 'error' | 'success'
  message: string
}>()

defineEmits<{
  dismiss: []
}>()
</script>

<template>
  <div
    class="mb-6 flex items-start gap-2.5 rounded-xl p-4 text-sm shadow-sm animate-fade-in"
    :class="kind === 'error'
      ? 'border border-[#e6b8a2] dark:border-red-900/60 bg-[#fff4ed] dark:bg-red-950/20 text-[#7a2f19] dark:text-red-300'
      : 'border border-[#b7d7b9] dark:border-emerald-900/60 bg-[#eff9ef] dark:bg-emerald-950/20 text-[#285c2d] dark:text-emerald-300'"
  >
    <AlertTriangle v-if="kind === 'error'" class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <Check v-else class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <div>
      <span class="font-bold">{{ kind === 'error' ? 'Error' : 'Success' }}:</span> {{ message }}
    </div>
    <button
      class="ml-auto rounded p-0.5 cursor-pointer"
      :class="kind === 'error' ? 'hover:bg-red-100 dark:hover:bg-red-900/40' : 'hover:bg-emerald-100 dark:hover:bg-emerald-900/40'"
      type="button"
      @click="$emit('dismiss')"
    >
      <X class="size-4" />
    </button>
  </div>
</template>
