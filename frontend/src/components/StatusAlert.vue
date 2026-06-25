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
      ? 'border border-[#e6b8a2] bg-[#fff4ed] text-[#7a2f19]'
      : 'border border-[#b7d7b9] bg-[#eff9ef] text-[#285c2d]'"
  >
    <AlertTriangle v-if="kind === 'error'" class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <Check v-else class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <div>
      <span class="font-bold">{{ kind === 'error' ? 'Error' : 'Success' }}:</span> {{ message }}
    </div>
    <button
      class="ml-auto rounded p-0.5 cursor-pointer"
      :class="kind === 'error' ? 'hover:bg-red-100' : 'hover:bg-emerald-100'"
      type="button"
      @click="$emit('dismiss')"
    >
      <X class="size-4" />
    </button>
  </div>
</template>
