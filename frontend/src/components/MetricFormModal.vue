<script setup lang="ts">
import { computed } from 'vue'
import { Save } from '@lucide/vue'
import type { Plant, SensorDevice } from '../api'
import ModalShell from './ModalShell.vue'

type MetricFormState = {
  id: string | null
  deviceId: string | null
  metricKey: string
  type: string
  customType: string
  name: string
  unit: string
  plantId: string | null
}

const props = defineProps<{
  form: MetricFormState
  devices: SensorDevice[]
  plants: Plant[]
  saving: boolean
}>()

defineEmits<{
  close: []
  save: []
  nameInput: []
}>()

const parentDeviceName = computed(() => {
  return props.devices.find((device) => device.id === props.form.deviceId)?.name || 'Unknown Device'
})
</script>

<template>
  <ModalShell :title="form.id ? 'Edit Metric' : 'Configure Metric'" @close="$emit('close')">
    <form class="space-y-4" @submit.prevent="$emit('save')">
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">Parent Device</label>
        <input :value="parentDeviceName" disabled class="w-full rounded-xl border border-card-border bg-panel-bg px-3 py-2 text-sm text-text-muted font-semibold cursor-not-allowed focus:outline-none">
      </div>
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">Metric Name</label>
        <input v-model="form.name" class="w-full rounded-xl border border-card-border bg-card-bg px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none" placeholder="e.g. Moisture Pin 1" required @input="$emit('nameInput')">
      </div>

      <!-- Readonly Telemetry Details -->
      <div class="border-t border-panel-border pt-3 space-y-2 text-xs text-text-muted">
        <div class="grid grid-cols-3 gap-2 bg-panel-bg rounded-xl p-3 border border-panel-border">
          <div>
            <span class="block text-xxs font-bold uppercase tracking-wider text-text-muted/80">Metric Key</span>
            <span class="font-mono font-semibold text-text-primary">{{ form.metricKey }}</span>
          </div>
          <div>
            <span class="block text-xxs font-bold uppercase tracking-wider text-text-muted/80">Type</span>
            <span class="font-semibold text-text-primary capitalize">{{ form.type === 'custom' ? form.customType : form.type.replace('_', ' ') }}</span>
          </div>
          <div>
            <span class="block text-xxs font-bold uppercase tracking-wider text-text-muted/80">Unit</span>
            <span class="font-semibold text-text-primary">{{ form.unit }}</span>
          </div>
        </div>
      </div>

      <!-- Link to Plant -->
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">Link to Plant</label>
        <select v-model="form.plantId" class="w-full rounded-xl border border-card-border bg-card-bg px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none cursor-pointer">
          <option :value="null">None (Unassigned)</option>
          <option v-for="plant in plants" :key="plant.id" :value="plant.id">{{ plant.name }}</option>
        </select>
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
