<script setup lang="ts">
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

defineProps<{
  state: QuickOnboardingState
  devices: SensorDevice[]
  unassignedMetricsByDevice: Record<string, Metric[]>
}>()

defineEmits<{
  close: []
  submit: []
}>()
</script>

<template>
  <ModalShell :title="`Connect Sensor to ${state.plantName}`" @close="$emit('close')">
    <form class="space-y-4" @submit.prevent="$emit('submit')">
      <div v-if="devices.length > 0" class="space-y-2">
        <label class="block text-xs font-bold uppercase tracking-wider text-stone-600">Device Option</label>
        <div class="flex gap-4">
          <label class="inline-flex items-center gap-2 text-sm text-stone-700 font-semibold cursor-pointer">
            <input v-model="state.useExistingDevice" type="radio" :value="false" class="text-[#2d6a4f] focus:ring-[#2d6a4f]">
            Create new ESP32 Device
          </label>
          <label class="inline-flex items-center gap-2 text-sm text-stone-700 font-semibold cursor-pointer">
            <input v-model="state.useExistingDevice" type="radio" :value="true" class="text-[#2d6a4f] focus:ring-[#2d6a4f]">
            Use existing Device
          </label>
        </div>
      </div>

      <div v-if="state.useExistingDevice" class="space-y-3">
        <div class="space-y-1">
          <label for="onboardDeviceSelect" class="block text-xs font-bold uppercase tracking-wider text-stone-600">Select Device</label>
          <select
            id="onboardDeviceSelect"
            v-model="state.selectedDeviceId"
            class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] bg-white cursor-pointer"
            required
          >
            <option v-for="device in devices" :key="device.id" :value="device.id">
              {{ device.name }} ({{ device.deviceKey }})
            </option>
          </select>
        </div>

        <div v-if="state.selectedDeviceId && (unassignedMetricsByDevice[state.selectedDeviceId] ?? []).length > 0" class="space-y-2">
          <label class="block text-xs font-bold uppercase tracking-wider text-stone-600">Metric Option</label>
          <div class="flex gap-4">
            <label class="inline-flex items-center gap-2 text-sm text-stone-700 font-semibold cursor-pointer">
              <input v-model="state.useExistingMetric" type="radio" :value="true" class="text-[#2d6a4f] focus:ring-[#2d6a4f]">
              Use existing free Metric
            </label>
            <label class="inline-flex items-center gap-2 text-sm text-stone-700 font-semibold cursor-pointer">
              <input v-model="state.useExistingMetric" type="radio" :value="false" class="text-[#2d6a4f] focus:ring-[#2d6a4f]">
              Add new Metric
            </label>
          </div>
        </div>

        <div v-if="state.useExistingMetric && state.selectedDeviceId && (unassignedMetricsByDevice[state.selectedDeviceId] ?? []).length > 0" class="space-y-1">
          <label for="onboardMetricSelect" class="block text-xs font-bold uppercase tracking-wider text-stone-600">Select Metric</label>
          <select
            id="onboardMetricSelect"
            v-model="state.selectedMetricId"
            class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] bg-white cursor-pointer"
            required
          >
            <option v-for="metric in unassignedMetricsByDevice[state.selectedDeviceId] ?? []" :key="metric.id" :value="metric.id">
              {{ metric.name }} ({{ metric.metricKey }} - {{ getMetricLabel(metric.type) }})
            </option>
          </select>
        </div>
      </div>

      <div v-else class="space-y-1">
        <label for="newDeviceName" class="block text-xs font-bold uppercase tracking-wider text-stone-600">Device Display Name</label>
        <input
          id="newDeviceName"
          v-model="state.newDeviceName"
          class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f]"
          placeholder="e.g. Living Room Controller"
          required
        >
        <p class="text-xs text-stone-500 mt-1">
          We'll auto-generate a secure device key and register a new soil moisture sensor.
        </p>
      </div>

      <div v-if="!state.useExistingDevice || !state.useExistingMetric" class="border-t border-stone-100 pt-4 space-y-3">
        <h3 class="text-xs font-bold uppercase tracking-wider text-[#2d6a4f]">Metric Configuration</h3>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="onboardMetricType" class="block text-xs font-semibold text-stone-600 mb-1">Metric Type</label>
            <select
              id="onboardMetricType"
              v-model="state.metricType"
              class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] bg-white cursor-pointer"
              required
            >
              <option value="soil_moisture">Soil Moisture</option>
              <option value="temperature">Temperature</option>
              <option value="humidity">Humidity</option>
              <option value="light">Ambient Light</option>
              <option value="custom">Custom...</option>
            </select>
          </div>

          <div>
            <label for="onboardMetricKey" class="block text-xs font-semibold text-stone-600 mb-1">Metric Key (Pin)</label>
            <input
              id="onboardMetricKey"
              v-model="state.metricKey"
              class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f] font-mono"
              placeholder="e.g. soil-1"
              required
            >
          </div>
        </div>

        <div v-if="state.metricType === 'custom'">
          <label for="onboardMetricCustomType" class="block text-xs font-semibold text-stone-600 mb-1">Custom Metric Type</label>
          <input
            id="onboardMetricCustomType"
            v-model="state.metricCustomType"
            class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f]"
            placeholder="e.g. ph_level"
            required
          >
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div class="col-span-2">
            <label for="onboardMetricName" class="block text-xs font-semibold text-stone-600 mb-1">Metric Name</label>
            <input
              id="onboardMetricName"
              v-model="state.metricName"
              class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f]"
              placeholder="e.g. Tomato Soil Moisture"
              required
            >
          </div>

          <div>
            <label for="onboardMetricUnit" class="block text-xs font-semibold text-stone-600 mb-1">Unit</label>
            <input
              id="onboardMetricUnit"
              v-model="state.metricUnit"
              class="w-full rounded-xl border border-[#cbd5c4] px-3 py-2 text-sm focus:border-[#2d6a4f] focus:ring-1 focus:ring-[#2d6a4f]"
              placeholder="e.g. percent"
              required
            >
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-2 border-t border-stone-100 pt-4">
        <button
          class="rounded-lg border border-stone-200 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
          type="button"
          @click="$emit('close')"
        >
          Cancel
        </button>
        <button
          class="inline-flex items-center gap-2 rounded-lg bg-[#2d6a4f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e4d35] disabled:cursor-wait disabled:opacity-60 cursor-pointer"
          type="submit"
          :disabled="state.loading"
        >
          <Cpu class="size-4" />
          {{ state.loading ? 'Setting up...' : 'Create Sensor Setup' }}
        </button>
      </div>
    </form>
  </ModalShell>
</template>
