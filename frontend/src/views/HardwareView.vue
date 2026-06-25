<script setup lang="ts">
import { CirclePlus, Cpu, QrCode, Save, Trash2 } from '@lucide/vue'
import { ref } from 'vue'
import type { Metric, MetricReading, SensorDevice } from '../api'
import MetricReadingBadge from '../components/MetricReadingBadge.vue'
import { getMetricLabel } from '../utils/metricHelpers'

type MetricAssignmentSummary = {
  plantId: string
  assignmentId: string
  plantName: string
}

defineProps<{
  devices: SensorDevice[]
  metricsByDeviceId: Record<string, Metric[]>
  metricAssignments: Record<string, MetricAssignmentSummary>
  latestReadings: Record<string, MetricReading | null>
}>()

defineEmits<{
  addDevice: []
  addMetric: [deviceId: string]
  editDevice: [device: SensorDevice]
  deleteDevice: [device: SensorDevice]
  requestSetupToken: [device: SensorDevice]
  editMetric: [metric: Metric]
  deleteMetric: [metric: Metric]
}>()

const pendingSetupDevice = ref<SensorDevice | null>(null)
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-lg font-bold text-stone-800">Metric Devices</h2>
        <p class="text-sm text-stone-500 font-medium">Provision ESP32 boards, configure metrics, and view live telemetry.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          class="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#2d6a4f] px-3.5 text-sm font-semibold text-white hover:bg-[#1e4d35] transition-colors shadow-sm cursor-pointer"
          type="button"
          @click="$emit('addDevice')"
        >
          <CirclePlus class="size-4" />
          Add Device
        </button>
      </div>
    </div>

    <div class="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div class="space-y-4">
        <div v-if="devices.length === 0" class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-white px-6 py-16 text-center shadow-sm">
          <div class="flex size-14 items-center justify-center rounded-full bg-stone-100 text-stone-500 mb-4">
            <Cpu class="size-7" />
          </div>
          <h3 class="text-base font-bold text-stone-800">No hardware devices</h3>
          <p class="mt-1 text-sm text-stone-500 max-w-sm">
            Add an ESP32 micro-controller board to start receiving live soil moisture measurements.
          </p>
          <button
            class="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#2d6a4f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e4d35] transition-colors cursor-pointer"
            type="button"
            @click="$emit('addDevice')"
          >
            Register ESP32 Device
          </button>
        </div>

        <div v-else class="grid gap-4 md:grid-cols-2">
          <article
            v-for="device in devices"
            :key="device.id"
            class="rounded-2xl border border-[#cbd5c4] bg-white p-5 shadow-sm space-y-4"
          >
            <div class="flex items-start justify-between gap-3">
              <div>
                <h3 class="font-bold text-stone-800 text-base">{{ device.name }}</h3>
                <p class="font-mono text-xs text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded inline-block mt-1">Key: {{ device.deviceKey }}</p>
                <p class="mt-1.5 text-xs text-stone-500">
                  Last seen: <span class="font-bold text-stone-700">{{ device.lastSeenAt || 'Never' }}</span>
                  <span v-if="!device.lastSeenAt" class="block text-xxs font-semibold text-amber-700">Waiting for first reading</span>
                </p>
              </div>

              <div class="flex shrink-0 gap-0.5">
                <button class="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors cursor-pointer" type="button" title="Rotate setup token / Show QR" @click="pendingSetupDevice = device">
                  <QrCode class="size-4" />
                </button>
                <button class="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors cursor-pointer" type="button" title="Edit Device" @click="$emit('editDevice', device)">
                  <Save class="size-4" />
                </button>
                <button class="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer" type="button" title="Delete Device" @click="$emit('deleteDevice', device)">
                  <Trash2 class="size-4" />
                </button>
              </div>
            </div>

            <div class="border-t border-stone-100 pt-3 space-y-2">
              <div class="flex items-center justify-between">
                <h4 class="text-xs font-bold text-stone-400 uppercase tracking-wider">Configured Metrics</h4>
                <button
                  class="inline-flex items-center gap-1 text-xxs font-bold text-[#2d6a4f] hover:text-[#1e4d35] transition-colors cursor-pointer"
                  type="button"
                  @click="$emit('addMetric', device.id)"
                >
                  <CirclePlus class="size-3" />
                  Add Metric
                </button>
              </div>

              <div
                v-for="metric in metricsByDeviceId[device.id] ?? []"
                :key="metric.id"
                class="flex items-center justify-between rounded-xl bg-stone-50 border border-stone-200/60 px-3 py-2 text-xs"
              >
                <div>
                  <div class="font-bold text-stone-800 flex items-center flex-wrap gap-1">
                    <span>{{ metric.name }}</span>
                    <span v-if="metricAssignments[metric.id]" class="text-xxs text-[#2d6a4f] bg-[#eef5f0] border border-[#d2e4d6] px-1.5 py-0.5 rounded font-semibold scale-90 origin-left">
                      Linked: {{ metricAssignments[metric.id].plantName }}
                    </span>
                  </div>
                  <div class="text-stone-500 font-mono text-xxs mt-0.5">Key: {{ metric.metricKey }} · Type: {{ getMetricLabel(metric.type) }}</div>
                </div>

                <div class="flex items-center gap-1">
                  <MetricReadingBadge class="mr-1" :reading="latestReadings[metric.id]" />
                  <button class="rounded p-1 text-stone-400 hover:bg-stone-200 hover:text-stone-700 cursor-pointer" type="button" title="Edit Metric" @click="$emit('editMetric', metric)">
                    <Save class="size-3.5" />
                  </button>
                  <button class="rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-600 cursor-pointer" type="button" title="Delete Metric" @click="$emit('deleteMetric', metric)">
                    <Trash2 class="size-3.5" />
                  </button>
                </div>
              </div>
              <div v-if="(metricsByDeviceId[device.id] ?? []).length === 0" class="text-xs text-stone-400 italic">No metrics configured on this device yet.</div>
            </div>
          </article>
        </div>
      </div>

      <div class="rounded-2xl border border-[#cbd5c4] bg-white p-5 shadow-sm space-y-4 self-start">
        <h3 class="text-xs font-bold uppercase tracking-wider text-stone-500">MQTT Broker Settings</h3>
        <p class="text-xs text-stone-600">The ESP32 publishes telemetry data via MQTT. Ensure your local broker is running on the following parameters:</p>

        <div class="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-2 text-xs font-mono text-stone-700">
          <div><span class="text-stone-400">Host:</span> <span class="font-semibold text-stone-800">localhost</span></div>
          <div><span class="text-stone-400">Port:</span> <span class="font-semibold text-stone-800">1883</span></div>
          <div>
            <span class="text-stone-400">Topic Schema:</span>
            <span class="font-semibold text-stone-600 text-xxs block mt-0.5 truncate" title="plantage/devices/{deviceKey}/metrics/{metricKey}/readings">
              plantage/devices/+/metrics/+/readings
            </span>
          </div>
        </div>

        <div class="bg-emerald-50 border border-emerald-100 rounded-xl p-3.5 text-xs text-emerald-800 space-y-1">
          <div class="font-bold flex items-center gap-1">
            <span>Quick Onboard Guide</span>
          </div>
          <div class="leading-relaxed">
            Connect the ESP32 to USB/Power, then scan the setup QR from a plant sensor setup or generate a fresh setup token from this device view.
          </div>
        </div>
      </div>
    </div>

    <div v-if="pendingSetupDevice" class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/40 px-4">
      <div class="w-full max-w-md rounded-xl bg-white p-5 shadow-xl border border-stone-200">
        <h3 class="text-base font-bold text-stone-800">Generate New Setup Token?</h3>
        <p class="mt-2 text-sm text-stone-600 leading-relaxed">
          This creates a new setup token and invalidates the previous token used by the ESP32. Update
          <span class="font-semibold text-stone-800">{{ pendingSetupDevice.name }}</span>
          with the new QR/token after continuing.
        </p>
        <div class="mt-5 flex justify-end gap-2">
          <button
            class="rounded-lg border border-stone-200 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            type="button"
            @click="pendingSetupDevice = null"
          >
            Cancel
          </button>
          <button
            class="rounded-lg bg-[#2d6a4f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e4d35] cursor-pointer"
            type="button"
            @click="$emit('requestSetupToken', pendingSetupDevice); pendingSetupDevice = null"
          >
            Generate Token & QR
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
