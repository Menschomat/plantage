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
        <label class="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">Location Name</label>
        <input v-model="form.name" class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] focus:outline-none" placeholder="e.g. Living Room, Greenhouse" required>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">Description</label>
        <textarea v-model="form.description" class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] focus:outline-none" placeholder="Optional notes..." rows="3"></textarea>
      </div>

      <div class="flex justify-end gap-2 border-t border-stone-100 pt-4">
        <button class="rounded-lg border border-stone-200 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer" type="button" @click="$emit('close')">
          Cancel
        </button>
        <button class="inline-flex items-center gap-2 rounded-lg bg-[#2d6a4f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e4d35] cursor-pointer" type="submit" :disabled="saving">
          <Save class="size-4" />
          {{ saving ? 'Saving...' : 'Save' }}
        </button>
      </div>
    </form>
  </ModalShell>
</template>
