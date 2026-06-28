<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import { Camera, ChevronLeft, ChevronRight, Settings2, X } from '@lucide/vue'
import { api, type DeviceSnapshot, type SensorDevice } from '../api'

const props = defineProps<{
  plantId: string
  plantName: string
}>()

defineEmits<{
  close: []
}>()

const snapshots = ref<DeviceSnapshot[]>([])
const assignedCameras = ref<SensorDevice[]>([])
const availableDevices = ref<SensorDevice[]>([])
const showSettings = ref(false)
const loading = ref(true)
const selectedIndex = ref(0)
const thumbRefs = ref<HTMLElement[]>([])

async function loadData() {
  loading.value = true
  try {
    const [snaps, cameras, devices] = await Promise.all([
      api.getPlantSnapshots(props.plantId),
      api.getPlantCameras(props.plantId),
      api.listSensorDevices(),
    ])
    snapshots.value = snaps
    assignedCameras.value = cameras
    availableDevices.value = devices
    if (selectedIndex.value >= snaps.length) {
      selectedIndex.value = Math.max(0, snaps.length - 1)
    }
  } catch (err) {
    console.error('Failed to load plant gallery data:', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadData()
})

watch(selectedIndex, async (newIdx) => {
  await nextTick()
  const target = thumbRefs.value[newIdx]
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }
})

async function toggleCameraAssignment(device: SensorDevice) {
  const isAssigned = assignedCameras.value.some((c) => c.id === device.id)
  try {
    if (isAssigned) {
      await api.unassignCameraFromPlant(props.plantId, device.id)
    } else {
      await api.assignCameraToPlant(props.plantId, device.id)
    }
    await loadData()
  } catch (err) {
    console.error('Failed to update camera assignment:', err)
  }
}

function prev() {
  if (snapshots.value.length === 0) return
  selectedIndex.value = (selectedIndex.value - 1 + snapshots.value.length) % snapshots.value.length
}

function next() {
  if (snapshots.value.length === 0) return
  selectedIndex.value = (selectedIndex.value + 1) % snapshots.value.length
}

function formatDate(iso: string) {
  try {
    const d = new Date(iso)
    return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return iso
  }
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 backdrop-blur-sm px-4">
    <div class="w-full max-w-2xl rounded-2xl bg-card-bg p-6 shadow-2xl border border-card-border flex flex-col max-h-[90vh]">
      <div class="flex items-center justify-between border-b border-panel-border pb-4">
        <div class="flex items-center gap-2">
          <Camera class="size-5 text-brand" />
          <h3 class="text-lg font-bold text-text-primary">Photo Gallery: {{ plantName }}</h3>
        </div>
        <div class="flex items-center gap-1">
          <button
            class="rounded-lg p-1.5 transition-colors cursor-pointer"
            :class="showSettings ? 'bg-badge-bg text-brand' : 'text-text-muted hover:bg-panel-bg hover:text-text-primary'"
            type="button"
            title="Manage Linked Camera Hardware"
            @click="showSettings = !showSettings"
          >
            <Settings2 class="size-5" />
          </button>
          <button class="rounded-lg p-1.5 text-text-muted hover:bg-panel-bg hover:text-text-primary cursor-pointer" type="button" @click="$emit('close')">
            <X class="size-5" />
          </button>
        </div>
      </div>

      <div v-if="showSettings" class="p-4 bg-panel-bg/80 border-b border-panel-border space-y-3">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-bold text-text-primary uppercase tracking-wider">Linked Camera Hardware</h4>
          <span class="text-xxs text-text-muted">Explicit One-to-Many Camera Assignment</span>
        </div>
        <p class="text-xs text-text-secondary">
          Select which camera devices send snapshots to this plant gallery. Camera devices must be explicitly assigned to display photos here.
        </p>
        <div class="space-y-1.5 max-h-40 overflow-y-auto pt-1">
          <div v-if="availableDevices.length === 0" class="text-xs text-text-muted italic">No registered devices found.</div>
          <label
            v-for="device in availableDevices"
            :key="device.id"
            class="flex items-center justify-between p-2 rounded-lg bg-card-bg border border-panel-border text-xs cursor-pointer hover:border-brand/50 transition-colors"
          >
            <span class="font-medium text-text-primary">{{ device.name }} <span class="text-text-muted font-mono">({{ device.deviceKey }})</span></span>
            <input
              type="checkbox"
              class="rounded text-brand focus:ring-brand cursor-pointer"
              :checked="assignedCameras.some((c) => c.id === device.id)"
              @change="toggleCameraAssignment(device)"
            />
          </label>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto py-6 flex flex-col items-center justify-center min-h-[340px]">
        <div v-if="loading" class="text-xs text-text-muted animate-pulse">
          Loading plant photos...
        </div>

        <div v-else-if="snapshots.length === 0" class="text-center py-8">
          <Camera class="size-12 text-text-muted mx-auto mb-2 opacity-40" />
          <p class="text-sm font-semibold text-text-secondary">No plant photos captured yet</p>
          <p class="text-xs text-text-muted mt-1 max-w-xs mx-auto">
            Click the <Settings2 class="inline size-3.5 text-brand" /> icon above to explicitly link a camera device, or run <code class="font-mono bg-panel-bg px-1 py-0.5 rounded">make mock-device --enable-camera</code> to simulate uploads.
          </p>
        </div>

        <div v-else class="w-full flex flex-col items-center">
          <div class="relative w-full aspect-video rounded-xl overflow-hidden bg-stone-950 border border-panel-border flex items-center justify-center shadow-inner group">
            <img :src="snapshots[selectedIndex].imageUrl" :alt="plantName" class="w-full h-full object-contain">

            <button
              v-if="snapshots.length > 1"
              class="absolute left-3 p-2.5 rounded-full bg-stone-900/70 text-white hover:bg-stone-900/95 transition-all cursor-pointer opacity-80 group-hover:opacity-100 shadow-lg border border-white/10"
              type="button"
              @click="prev"
            >
              <ChevronLeft class="size-5" />
            </button>

            <button
              v-if="snapshots.length > 1"
              class="absolute right-3 p-2.5 rounded-full bg-stone-900/70 text-white hover:bg-stone-900/95 transition-all cursor-pointer opacity-80 group-hover:opacity-100 shadow-lg border border-white/10"
              type="button"
              @click="next"
            >
              <ChevronRight class="size-5" />
            </button>

            <div class="absolute bottom-3 right-3 bg-stone-950/85 text-white text-xxs px-3 py-1 rounded-full font-mono border border-white/10 shadow-sm">
              {{ selectedIndex + 1 }} / {{ snapshots.length }}
            </div>
          </div>

          <div class="mt-3 text-center">
            <p class="text-xs font-bold text-text-primary">
              Captured: {{ formatDate(snapshots[selectedIndex].capturedAt) }}
            </p>
            <p class="text-xxs text-text-muted font-mono mt-0.5">
              Device: {{ snapshots[selectedIndex].deviceKey }}
            </p>
          </div>

          <div v-if="snapshots.length > 1" class="w-full mt-4">
            <div class="flex gap-2.5 overflow-x-auto max-w-full py-2 px-2 scroll-smooth snap-x snap-mandatory rounded-xl bg-panel-bg/60 border border-panel-border">
              <button
                v-for="(snap, idx) in snapshots"
                :key="snap.id"
                ref="thumbRefs"
                class="size-14 rounded-lg overflow-hidden border-2 transition-all cursor-pointer shrink-0 snap-center"
                :class="idx === selectedIndex ? 'border-brand ring-2 ring-brand/40 ring-offset-2 ring-offset-card-bg scale-105 shadow-md' : 'border-transparent opacity-50 hover:opacity-100'"
                @click="selectedIndex = idx"
              >
                <img :src="snap.imageUrl" alt="thumbnail" class="w-full h-full object-cover">
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="border-t border-panel-border pt-4 flex justify-end">
        <button class="rounded-xl bg-panel-bg px-5 py-2 text-xs font-semibold text-text-primary hover:bg-card-border cursor-pointer transition-colors" type="button" @click="$emit('close')">
          Close
        </button>
      </div>
    </div>
  </div>
</template>
