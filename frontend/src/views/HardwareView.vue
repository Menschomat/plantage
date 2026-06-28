<script setup lang="ts">
import { CirclePlus, Cpu, QrCode, Pencil, Trash2, Radio, BookOpen, Network, Cable } from '@lucide/vue'
import { ref } from 'vue'
import type { Metric, MetricReading, SensorDevice } from '../api'
import MetricReadingBadge from '../components/MetricReadingBadge.vue'
import WebSerialModal from '../components/WebSerialModal.vue'
import { getMetricLabel, formatLastSeen } from '../utils/metricHelpers'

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
  editDevice: [device: SensorDevice]
  deleteDevice: [device: SensorDevice]
  requestSetupToken: [device: SensorDevice]
  editMetric: [metric: Metric]
  deleteMetric: [metric: Metric]
}>()

const pendingSetupDevice = ref<SensorDevice | null>(null)
const isWebSerialOpen = ref(false)
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-lg font-bold text-text-primary">Metric Devices</h2>
        <p class="text-sm text-text-muted font-medium">Provision ESP32 boards, configure metrics, and view live telemetry.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          class="hidden md:inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-panel-border bg-card-bg px-3.5 text-sm font-semibold text-text-primary hover:bg-panel-bg transition-colors shadow-sm cursor-pointer"
          type="button"
          @click="isWebSerialOpen = true"
        >
          <Cable class="size-4 text-brand" />
          USB Hardware Tools
        </button>
        <button
          class="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-brand px-3.5 text-sm font-semibold text-white hover:bg-brand-hover transition-colors shadow-sm cursor-pointer"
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
        <div v-if="devices.length === 0" class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-panel-border bg-card-bg px-6 py-16 text-center shadow-sm">
          <div class="flex size-14 items-center justify-center rounded-full bg-panel-bg text-text-muted mb-4">
            <Cpu class="size-7" />
          </div>
          <h3 class="text-base font-bold text-text-primary">No hardware devices</h3>
          <p class="mt-1 text-sm text-text-muted max-w-sm">
            Add an ESP32 micro-controller board to start receiving live soil moisture measurements.
          </p>
          <button
            class="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover transition-colors cursor-pointer"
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
            class="rounded-2xl border border-card-border bg-card-bg p-5 shadow-sm space-y-4"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0 flex-1">
                <h3 class="font-bold text-text-primary text-base truncate">{{ device.name }}</h3>
                <div class="flex flex-wrap items-center gap-1.5 mt-1">
                  <span class="font-mono text-xs text-text-muted bg-panel-bg px-1.5 py-0.5 rounded break-all max-w-full">Key: {{ device.deviceKey }}</span>
                  <a
                    v-if="device.ipAddress"
                    :href="'http://' + device.ipAddress"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="font-mono text-xs font-semibold text-brand bg-brand/10 border border-brand/20 px-2 py-0.5 rounded hover:bg-brand/20 transition-colors inline-flex items-center gap-1 cursor-pointer"
                    title="Open device local network address"
                  >
                    <Network class="size-3" />
                    {{ device.ipAddress }}
                  </a>
                </div>
                <p class="mt-1.5 text-xs text-text-muted">
                  Last seen: <span class="font-bold text-text-secondary">{{ formatLastSeen(device.lastSeenAt) }}</span>
                  <span v-if="!device.lastSeenAt" class="block text-xxs font-semibold text-amber-700">Waiting for first reading</span>
                </p>
              </div>

              <div class="flex shrink-0 gap-0.5">
                <button class="rounded-lg p-1.5 text-text-muted hover:bg-panel-bg hover:text-text-primary transition-colors cursor-pointer" type="button" title="Rotate setup token / Show QR" @click="pendingSetupDevice = device">
                  <QrCode class="size-4" />
                </button>
                <button class="rounded-lg p-1.5 text-text-muted hover:bg-panel-bg hover:text-text-primary transition-colors cursor-pointer" type="button" title="Edit Device" @click="$emit('editDevice', device)">
                  <Pencil class="size-4" />
                </button>
                <button class="rounded-lg p-1.5 text-text-muted hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer" type="button" title="Delete Device" @click="$emit('deleteDevice', device)">
                  <Trash2 class="size-4" />
                </button>
              </div>
            </div>

            <div class="border-t border-panel-border pt-3 space-y-2">
              <div class="flex items-center justify-between">
                <h4 class="text-xs font-bold text-text-muted uppercase tracking-wider">Configured Metrics</h4>
              </div>

              <div
                v-for="metric in metricsByDeviceId[device.id] ?? []"
                :key="metric.id"
                class="flex items-center justify-between rounded-xl bg-panel-bg border border-panel-border px-3 py-2 text-xs gap-2"
              >
                <div class="min-w-0 flex-1">
                  <div class="font-bold text-text-primary flex items-center flex-wrap gap-1">
                    <span>{{ metric.name }}</span>
                    <span v-if="metricAssignments[metric.id]" class="text-xxs text-brand bg-badge-bg border border-card-border px-1.5 py-0.5 rounded font-semibold scale-90 origin-left">
                      Linked: {{ metricAssignments[metric.id].plantName }}
                    </span>
                  </div>
                  <div class="text-text-muted font-mono text-xxs mt-0.5 break-all">Key: {{ metric.metricKey }} · Type: {{ getMetricLabel(metric.type) }}</div>
                </div>

                <div class="flex items-center gap-1">
                  <MetricReadingBadge class="mr-1" :reading="latestReadings[metric.id]" />
                  <button class="rounded p-1 text-text-muted hover:bg-panel-bg hover:text-text-primary cursor-pointer" type="button" title="Edit Metric" @click="$emit('editMetric', metric)">
                    <Pencil class="size-3.5" />
                  </button>
                  <button class="rounded p-1 text-text-muted hover:bg-red-50 hover:text-red-600 cursor-pointer" type="button" title="Delete Metric" @click="$emit('deleteMetric', metric)">
                    <Trash2 class="size-3.5" />
                  </button>
                </div>
              </div>
              <div v-if="(metricsByDeviceId[device.id] ?? []).length === 0" class="text-xs text-text-muted italic">No metrics configured on this device yet.</div>
            </div>
          </article>
        </div>
      </div>

      <div class="rounded-2xl border border-card-border bg-card-bg p-5 shadow-sm space-y-5 self-start">
        <div>
          <h3 class="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
            <Radio class="size-4 text-brand" />
            Telemetry & Provisioning
          </h3>
          <p class="mt-1.5 text-xs text-text-secondary leading-relaxed">
            Provision micro-controllers or run virtual devices to stream real-time environmental data to your dashboard.
          </p>
        </div>

        <div class="space-y-3 border-t border-panel-border pt-4">
          <h4 class="text-xs font-bold text-text-primary flex items-center gap-1.5">
            <BookOpen class="size-3.5 text-brand" />
            Quick Setup Workflow
          </h4>
          
          <ol class="space-y-2.5 text-xs text-text-secondary">
            <li class="flex items-start gap-2">
              <span class="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand font-bold text-xxs mt-0.5">1</span>
              <div>
                <strong class="text-text-primary font-semibold">Register Device</strong>
                <p class="text-text-muted text-xxs mt-0.5">Add a hardware board above to generate its token & setup QR code.</p>
              </div>
            </li>
            <li class="flex items-start gap-2">
              <span class="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand font-bold text-xxs mt-0.5">2</span>
              <div>
                <strong class="text-text-primary font-semibold">Connect & Flash</strong>
                <p class="text-text-muted text-xxs mt-0.5">Flash ESP32 with MicroPython firmware or test locally with <code class="bg-panel-bg px-1 py-0.5 rounded font-mono break-all">make mock-device</code>.</p>
              </div>
            </li>
            <li class="flex items-start gap-2">
              <span class="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand font-bold text-xxs mt-0.5">3</span>
              <div class="min-w-0 flex-1">
                <strong class="text-text-primary font-semibold">Live Telemetry & Photos</strong>
                <p class="text-text-muted text-xxs mt-0.5 leading-normal">Telemetry auto-routes via REST HTTP endpoints:</p>
                <code class="bg-panel-bg px-1.5 py-1 rounded font-mono text-xxs break-all block mt-1 border border-panel-border text-text-primary max-w-full">/api/v1/sensor-devices/{deviceKey}/readings</code>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </div>

    <div v-if="pendingSetupDevice" class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/40 px-4">
      <div class="w-full max-w-md rounded-xl bg-card-bg p-5 shadow-xl border border-card-border">
        <h3 class="text-base font-bold text-text-primary">Generate New Setup Token?</h3>
        <p class="mt-2 text-sm text-text-secondary leading-relaxed">
          This creates a new setup token and invalidates the previous token used by the ESP32. Update
          <span class="font-semibold text-text-primary">{{ pendingSetupDevice.name }}</span>
          with the new QR/token after continuing.
        </p>
        <div class="mt-5 flex justify-end gap-2">
          <button
            class="rounded-lg border border-panel-border px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-panel-bg cursor-pointer"
            type="button"
            @click="pendingSetupDevice = null"
          >
            Cancel
          </button>
          <button
            class="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover cursor-pointer"
            type="button"
            @click="$emit('requestSetupToken', pendingSetupDevice); pendingSetupDevice = null"
          >
            Generate Token & QR
          </button>
        </div>
      </div>
    </div>

    <WebSerialModal :open="isWebSerialOpen" @close="isWebSerialOpen = false" />
  </div>
</template>
