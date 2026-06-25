<script setup lang="ts">
import { computed } from 'vue'
import { Cpu } from '@lucide/vue'
import type { Metric, SensorDevice } from '../api'
import { getMetricLabel } from '../utils/metricHelpers'
import ModalShell from './ModalShell.vue'

type QuickOnboardingState = {
  visible: boolean
  plantId: string | null
  plantName: string
  useExistingDevice: boolean
  selectedDeviceId: string | null
  newDeviceName: string
  useExistingMetric: boolean
  selectedMetricId: string | null
  metricName: string
  metricKey: string
  metricType: string
  metricCustomType: string
  metricUnit: string
  loading: boolean
}

const props = defineProps<{
  state: QuickOnboardingState
  devices: SensorDevice[]
  unassignedMetricsByDevice: Record<string, Metric[]>
}>()

defineEmits<{
  close: []
  submit: []
}>()

const devicesWithUnassignedMetrics = computed(() => {
  return props.devices.filter((device) => {
    const list = props.unassignedMetricsByDevice[device.id] ?? []
    return list.length > 0
  })
})

const currentUnassignedMetrics = computed(() => {
  if (!props.state.selectedDeviceId) return []
  return props.unassignedMetricsByDevice[props.state.selectedDeviceId] ?? []
})
</script>

<template>
  <ModalShell :title="`Connect Sensor to ${state.plantName}`" @close="$emit('close')">
    <div v-if="devicesWithUnassignedMetrics.length === 0" class="text-center py-6 px-4 bg-panel-bg rounded-2xl border border-panel-border">
      <div class="flex size-12 items-center justify-center rounded-full bg-panel-bg/50 border border-panel-border text-text-muted mx-auto mb-3">
        <Cpu class="size-6 animate-pulse text-brand" />
      </div>
      <p class="text-sm font-bold text-text-primary">No unassigned sensors found</p>
      <p class="text-xs text-text-secondary mt-1.5 max-w-xs mx-auto leading-relaxed">
        Please register and onboard an ESP32 device under the **Metric Devices** tab first. Once it connects and propagates its readings, it will appear here.
      </p>
      <div class="mt-4 flex justify-center">
        <button
          class="rounded-lg bg-panel-bg border border-card-border hover:bg-panel-bg/85 px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer transition-colors"
          type="button"
          @click="$emit('close')"
        >
          Go Back
        </button>
      </div>
    </div>

    <form v-else class="space-y-4" @submit.prevent="$emit('submit')">
      <!-- Select Device -->
      <div class="space-y-1">
        <label for="onboardDeviceSelect" class="block text-xs font-bold uppercase tracking-wider text-text-secondary">Select Device</label>
        <select
          id="onboardDeviceSelect"
          v-model="state.selectedDeviceId"
          class="w-full rounded-xl border border-card-border px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand bg-card-bg cursor-pointer text-text-primary"
          required
        >
          <option :value="null" disabled>Choose a device...</option>
          <option v-for="device in devicesWithUnassignedMetrics" :key="device.id" :value="device.id">
            {{ device.name }} ({{ device.deviceKey }})
          </option>
        </select>
      </div>

      <!-- Select Metric -->
      <div v-if="state.selectedDeviceId" class="space-y-1">
        <label for="onboardMetricSelect" class="block text-xs font-bold uppercase tracking-wider text-text-secondary">Select Metric</label>
        <select
          id="onboardMetricSelect"
          v-model="state.selectedMetricId"
          class="w-full rounded-xl border border-card-border px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand bg-card-bg cursor-pointer text-text-primary"
          required
        >
          <option :value="null" disabled>Choose a sensor...</option>
          <option v-for="metric in currentUnassignedMetrics" :key="metric.id" :value="metric.id">
            {{ metric.metricKey }} · {{ getMetricLabel(metric.type) }}
          </option>
        </select>
      </div>

      <!-- Custom Metric Name -->
      <div v-if="state.selectedMetricId" class="space-y-1">
        <label for="onboardMetricName" class="block text-xs font-bold uppercase tracking-wider text-text-secondary">Metric Display Name</label>
        <input
          id="onboardMetricName"
          v-model="state.metricName"
          class="w-full rounded-xl border border-card-border px-3 py-2 text-sm focus:border-brand focus:ring-1 focus:ring-brand bg-card-bg text-text-primary"
          placeholder="e.g. Tomato Soil Moisture"
          required
        >
      </div>

      <div class="flex justify-end gap-2 border-t border-panel-border pt-4">
        <button
          class="rounded-lg border border-card-border px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-panel-bg hover:text-text-primary cursor-pointer"
          type="button"
          @click="$emit('close')"
        >
          Cancel
        </button>
        <button
          class="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover disabled:cursor-wait disabled:opacity-60 cursor-pointer"
          type="submit"
          :disabled="state.loading || !state.selectedMetricId"
        >
          <Cpu class="size-4" />
          {{ state.loading ? 'Connecting...' : 'Connect Sensor' }}
        </button>
      </div>
    </form>
  </ModalShell>
</template>
