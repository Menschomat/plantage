<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import { Camera, ChevronLeft, ChevronRight, X } from '@lucide/vue'
import { api, type DeviceSnapshot } from '../api'

const props = defineProps<{
  plantId: string
  plantName: string
}>()

defineEmits<{
  close: []
}>()

const snapshots = ref<DeviceSnapshot[]>([])
const loading = ref(true)
const selectedIndex = ref(0)
const thumbRefs = ref<HTMLElement[]>([])

onMounted(async () => {
  try {
    snapshots.value = await api.getPlantSnapshots(props.plantId)
  } catch (err) {
    console.error('Failed to load plant snapshots:', err)
  } finally {
    loading.value = false
  }
})

watch(selectedIndex, async (newIdx) => {
  await nextTick()
  const target = thumbRefs.value[newIdx]
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }
})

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
        <button class="rounded-lg p-1.5 text-text-muted hover:bg-panel-bg hover:text-text-primary cursor-pointer" type="button" @click="$emit('close')">
          <X class="size-5" />
        </button>
      </div>

      <div class="flex-1 overflow-y-auto py-6 flex flex-col items-center justify-center min-h-[340px]">
        <div v-if="loading" class="text-xs text-text-muted animate-pulse">
          Loading plant photos...
        </div>

        <div v-else-if="snapshots.length === 0" class="text-center py-8">
          <Camera class="size-12 text-text-muted mx-auto mb-2 opacity-40" />
          <p class="text-sm font-semibold text-text-secondary">No plant photos captured yet</p>
          <p class="text-xs text-text-muted mt-1 max-w-xs mx-auto">
            Enable the ESP32-S3-CAM camera module or run <code class="font-mono bg-panel-bg px-1 py-0.5 rounded">make mock-device --enable-camera</code> to simulate photos.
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
