<script setup lang="ts">
import { X } from '@lucide/vue'

defineProps<{
  title: string
  maxWidth?: string
}>()

defineEmits<{
  close: []
}>()
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
    <div class="w-full rounded-2xl border border-card-border bg-card-bg p-6 shadow-xl" :class="maxWidth ?? 'max-w-md'">
      <div class="mb-4 flex items-center justify-between border-b border-panel-border pb-3">
        <slot name="header">
          <h3 class="text-lg font-bold text-text-primary">{{ title }}</h3>
        </slot>
        <button class="rounded-lg p-1 text-text-muted hover:bg-panel-bg hover:text-text-primary cursor-pointer" type="button" @click="$emit('close')">
          <X class="size-5" />
        </button>
      </div>
      <slot />
    </div>
  </div>
</template>
