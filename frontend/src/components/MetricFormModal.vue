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
        <label class="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">Parent Device</label>
        <input :value="parentDeviceName" disabled class="w-full rounded-xl border border-[#cbd5c4] bg-stone-50 px-3 py-2 text-sm text-stone-500 font-semibold cursor-not-allowed focus:outline-none">
      </div>
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">Metric Name</label>
        <input v-model="form.name" class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] focus:outline-none" placeholder="e.g. Moisture Pin 1" required @input="$emit('nameInput')">
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">Metric Type</label>
          <select v-model="form.type" class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] focus:outline-none bg-white cursor-pointer" required>
            <option value="soil_moisture">Soil Moisture</option>
            <option value="temperature">Temperature</option>
            <option value="humidity">Humidity</option>
            <option value="light">Ambient Light</option>
            <option value="custom">Custom...</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">Metric Key (Pin)</label>
          <input v-model="form.metricKey" class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm font-mono focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] focus:outline-none" placeholder="soil-1" required>
        </div>
      </div>

      <div v-if="form.type === 'custom'">
        <label class="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">Custom Metric Type</label>
        <input v-model="form.customType" class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] focus:outline-none" placeholder="e.g. ph_level" required>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">Unit</label>
          <input v-model="form.unit" class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] focus:outline-none" required>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">Link to Plant</label>
          <select v-model="form.plantId" class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] focus:outline-none bg-white cursor-pointer">
            <option :value="null">None (Unassigned)</option>
            <option v-for="plant in plants" :key="plant.id" :value="plant.id">{{ plant.name }}</option>
          </select>
        </div>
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
