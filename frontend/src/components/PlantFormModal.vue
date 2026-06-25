<script setup lang="ts">
import { Save } from '@lucide/vue'
import type { Location } from '../api'
import ModalShell from './ModalShell.vue'

type PlantFormState = {
  id: string | null
  name: string
  species: string
  notes: string
  locationId: string | null
}

defineProps<{
  form: PlantFormState
  locations: Location[]
  saving: boolean
}>()

defineEmits<{
  close: []
  save: []
}>()
</script>

<template>
  <ModalShell :title="form.id ? 'Edit Plant' : 'Add Plant'" @close="$emit('close')">
    <form class="space-y-4" @submit.prevent="$emit('save')">
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">Plant Name</label>
        <input v-model="form.name" class="w-full rounded-xl border border-card-border bg-card-bg px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none" placeholder="e.g. Monstera Deliciosa" required>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">Species</label>
        <input v-model="form.species" class="w-full rounded-xl border border-card-border bg-card-bg px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none" placeholder="e.g. Philodendron">
      </div>
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">Location</label>
        <select v-model="form.locationId" class="w-full rounded-xl border border-card-border bg-card-bg px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none" required>
          <option v-for="location in locations" :key="location.id" :value="location.id">{{ location.name }}</option>
        </select>
        <p v-if="locations.length === 0" class="text-xs text-red-500 mt-1">Please create a Location first before adding plants.</p>
      </div>
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">Notes</label>
        <textarea v-model="form.notes" class="w-full rounded-xl border border-card-border bg-card-bg px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none" placeholder="Watering schedules or health notes..." rows="3"></textarea>
      </div>

      <div class="flex justify-end gap-2 border-t border-panel-border pt-4">
        <button class="rounded-lg border border-card-border px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-panel-bg hover:text-text-primary cursor-pointer" type="button" @click="$emit('close')">
          Cancel
        </button>
        <button class="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover cursor-pointer" type="submit" :disabled="saving || locations.length === 0">
          <Save class="size-4" />
          {{ saving ? 'Saving...' : 'Save' }}
        </button>
      </div>
    </form>
  </ModalShell>
</template>
