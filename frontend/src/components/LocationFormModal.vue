<script setup lang="ts">
import { Save } from '@lucide/vue'
import ModalShell from './ModalShell.vue'

type LocationFormState = {
  id: string | null
  name: string
  description: string
}

defineProps<{
  form: LocationFormState
  saving: boolean
}>()

defineEmits<{
  close: []
  save: []
}>()
</script>

<template>
  <ModalShell :title="form.id ? 'Edit Location' : 'Add Location'" @close="$emit('close')">
    <form class="space-y-4" @submit.prevent="$emit('save')">
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">Location Name</label>
        <input v-model="form.name" class="w-full rounded-xl border border-card-border bg-card-bg px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none" placeholder="e.g. Living Room, Greenhouse" required>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">Description</label>
        <textarea v-model="form.description" class="w-full rounded-xl border border-card-border bg-card-bg px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none" placeholder="Optional notes..." rows="3"></textarea>
      </div>

      <div class="flex justify-end gap-2 border-t border-panel-border pt-4">
        <button class="rounded-lg border border-card-border px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-panel-bg hover:text-text-primary cursor-pointer" type="button" @click="$emit('close')">
          Cancel
        </button>
        <button class="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover cursor-pointer" type="submit" :disabled="saving">
          <Save class="size-4" />
          {{ saving ? 'Saving...' : 'Save' }}
        </button>
      </div>
    </form>
  </ModalShell>
</template>
