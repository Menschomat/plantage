<script setup lang="ts">
import { ref } from 'vue'
import { Camera, CirclePlus, Cpu, Leaf, Pencil, Trash2, X } from '@lucide/vue'
import type { Location, MetricReading, Plant, PlantMetricAssignment } from '../api'
import MetricReadingBadge from '../components/MetricReadingBadge.vue'
import PlantGalleryModal from '../components/PlantGalleryModal.vue'
import { getMetricLabel } from '../utils/metricHelpers'

defineProps<{
  locations: Location[]
  plants: Plant[]
  filteredPlants: Plant[]
  selectedLocationId: string | 'all'
  plantCountByLocation: Record<string, number>
  assignmentsByPlant: Record<string, PlantMetricAssignment[]>
  latestReadings: Record<string, MetricReading | null>
}>()

defineEmits<{
  'update:selectedLocationId': [locationId: string | 'all']
  addLocation: []
  editLocation: [location: Location]
  deleteLocation: [location: Location]
  addPlant: []
  editPlant: [plant: Plant]
  deletePlant: [plant: Plant]
  removeAssignment: [plantId: string, assignmentId: string]
  quickOnboard: [plant: Plant]
}>()

const activeGalleryPlant = ref<Plant | null>(null)
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-[260px_1fr]">
    <aside class="space-y-4">
      <div class="rounded-2xl border border-card-border bg-card-bg p-4 shadow-sm">
        <div class="mb-3 flex items-center justify-between">
          <h2 class="text-xs font-bold uppercase tracking-wider text-text-muted">Locations</h2>
          <span class="rounded-full bg-badge-bg border border-card-border px-2 py-0.5 text-xs font-bold text-brand">
            {{ locations.length }}
          </span>
        </div>
        <div class="space-y-1">
          <button
            class="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors hover:bg-panel-bg hover:text-text-primary cursor-pointer"
            :class="selectedLocationId === 'all' ? 'bg-badge-bg text-brand border border-card-border' : 'text-text-secondary'"
            type="button"
            @click="$emit('update:selectedLocationId', 'all')"
          >
            <span class="flex items-center gap-2">
              <Leaf class="size-4" />
              All locations
            </span>
            <span class="text-xs bg-panel-bg px-1.5 py-0.5 rounded border border-panel-border text-text-secondary font-mono">{{ plants.length }}</span>
          </button>
          <button
            v-for="location in locations"
            :key="location.id"
            class="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors hover:bg-panel-bg hover:text-text-primary group cursor-pointer"
            :class="selectedLocationId === location.id ? 'bg-badge-bg text-brand border border-card-border' : 'text-text-secondary'"
            type="button"
            @click="$emit('update:selectedLocationId', location.id)"
          >
            <span class="truncate">{{ location.name }}</span>
            <div class="flex items-center gap-1.5">
              <span class="text-xs bg-panel-bg group-hover:bg-panel-bg/85 px-1.5 py-0.5 rounded border border-panel-border text-text-secondary font-mono">{{ plantCountByLocation[location.id] ?? 0 }}</span>
              <button class="opacity-0 group-hover:opacity-100 p-0.5 text-text-muted hover:text-text-primary transition-opacity cursor-pointer" type="button" title="Edit location" @click.stop="$emit('editLocation', location)">
                <Pencil class="size-3.5" />
              </button>
              <button class="opacity-0 group-hover:opacity-100 p-0.5 text-text-muted hover:text-red-500 transition-opacity cursor-pointer" type="button" title="Delete location" @click.stop="$emit('deleteLocation', location)">
                <Trash2 class="size-3.5" />
              </button>
            </div>
          </button>
        </div>

        <div class="mt-4 border-t border-panel-border pt-3">
          <button
            class="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-card-border py-2 text-xs font-bold text-brand hover:bg-panel-bg hover:border-brand transition-all cursor-pointer"
            type="button"
            @click="$emit('addLocation')"
          >
            <CirclePlus class="size-3.5" />
            Add Location
          </button>
        </div>
      </div>
    </aside>

    <div class="space-y-6">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-bold text-text-primary">
          {{ selectedLocationId === 'all' ? 'All Plants' : (locations.find((location) => location.id === selectedLocationId)?.name || 'Plants') }}
        </h2>
        <button
          class="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover shadow-sm transition-colors cursor-pointer"
          type="button"
          @click="$emit('addPlant')"
        >
          <CirclePlus class="size-4" />
          Add Plant
        </button>
      </div>

      <div v-if="filteredPlants.length === 0" class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-panel-border bg-card-bg px-6 py-16 text-center shadow-sm">
        <div class="flex size-14 items-center justify-center rounded-full bg-badge-bg text-brand border border-card-border mb-4">
          <Leaf class="size-7" />
        </div>
        <h3 class="text-base font-bold text-text-primary">No plants found</h3>
        <p class="mt-1 text-sm text-text-muted max-w-sm">
          {{ selectedLocationId === 'all' ? 'Get started by creating a plant and connecting a wireless moisture metric.' : 'No plants are registered in this location yet.' }}
        </p>
        <div class="mt-6 flex gap-3">
          <button
            v-if="locations.length === 0"
            class="inline-flex items-center gap-1.5 rounded-lg border border-card-border bg-card-bg px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-panel-bg hover:text-text-primary transition-colors cursor-pointer"
            type="button"
            @click="$emit('addLocation')"
          >
            Add Location
          </button>
          <button
            class="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover transition-colors cursor-pointer"
            type="button"
            @click="$emit('addPlant')"
          >
            Add Plant
          </button>
        </div>
      </div>

      <div v-else class="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        <article
          v-for="plant in filteredPlants"
          :key="plant.id"
          class="group relative flex flex-col justify-between rounded-2xl border border-card-border bg-card-bg p-5 shadow-sm hover:shadow-md hover:border-[#b8cab0] transition-all duration-200"
        >
          <div>
            <div class="flex items-start justify-between gap-3">
              <div>
                <h3 class="text-base font-bold text-text-primary group-hover:text-brand transition-colors line-clamp-1">{{ plant.name }}</h3>
                <div class="mt-1 flex flex-wrap gap-1.5 items-center text-xs text-text-muted">
                  <span class="font-semibold bg-panel-bg px-1.5 py-0.5 rounded border border-panel-border text-text-secondary">{{ plant.locationName }}</span>
                  <span v-if="plant.species" class="italic font-medium">{{ plant.species }}</span>
                </div>
              </div>
              <div class="flex shrink-0 gap-0.5">
                <button class="rounded-lg p-1.5 text-text-muted hover:bg-panel-bg hover:text-brand transition-colors cursor-pointer" type="button" title="View Plant Photos" @click="activeGalleryPlant = plant">
                  <Camera class="size-4" />
                </button>
                <button class="rounded-lg p-1.5 text-text-muted hover:bg-panel-bg hover:text-text-primary transition-colors cursor-pointer" type="button" title="Edit plant" @click="$emit('editPlant', plant)">
                  <Pencil class="size-4" />
                </button>
                <button class="rounded-lg p-1.5 text-text-muted hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer" type="button" title="Delete plant" @click="$emit('deletePlant', plant)">
                  <Trash2 class="size-4" />
                </button>
              </div>
            </div>

            <p v-if="plant.notes" class="mt-3 text-xs text-text-secondary bg-panel-bg p-2.5 rounded-xl border border-panel-border line-clamp-3">{{ plant.notes }}</p>

            <div class="mt-4 pt-4 border-t border-panel-border space-y-2">
              <div
                v-for="assignment in assignmentsByPlant[plant.id] ?? []"
                :key="assignment.id"
                class="rounded-xl border border-panel-border bg-panel-bg p-3 space-y-2"
              >
                <div class="flex items-center justify-between text-xs">
                  <div>
                    <div class="font-bold text-text-primary flex items-center gap-1.5">
                      <span class="relative flex h-2 w-2">
                        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75"></span>
                        <span class="relative inline-flex rounded-full h-2 w-2 bg-brand"></span>
                      </span>
                      {{ assignment.metricName }}
                    </div>
                    <div class="text-text-muted font-mono mt-0.5 text-xxs">
                      {{ assignment.deviceKey }} · {{ assignment.metricType }}
                    </div>
                  </div>
                  <button class="rounded-md p-1 text-text-muted hover:bg-card-bg hover:text-text-primary cursor-pointer" type="button" title="Remove Assignment" @click="$emit('removeAssignment', plant.id, assignment.id)">
                    <X class="size-3.5" />
                  </button>
                </div>

                <div class="mt-2">
                  <div class="flex items-center justify-between text-text-secondary mb-1 font-semibold" style="font-size: 10px;">
                    <span>{{ getMetricLabel(assignment.metricType) }}</span>
                    <MetricReadingBadge :reading="latestReadings[assignment.metricId]" />
                  </div>
                  <div v-if="latestReadings[assignment.metricId] && (assignment.metricType === 'soil_moisture' || assignment.metricType === 'humidity' || latestReadings[assignment.metricId]?.unit === 'percent')" class="h-2 w-full bg-panel-border/60 rounded-full overflow-hidden border border-panel-border/30">
                    <div
                      class="h-full bg-blue-500 transition-all duration-500"
                      :style="{ width: Math.min(100, Math.max(0, latestReadings[assignment.metricId]?.numericValue ?? 0)) + '%' }"
                    ></div>
                  </div>
                </div>
              </div>

              <div v-if="(assignmentsByPlant[plant.id] ?? []).length === 0" class="pt-1">
                  <button
                    class="inline-flex w-full h-9 items-center justify-center gap-2 rounded-xl bg-panel-bg hover:bg-panel-bg/85 text-text-secondary hover:text-text-primary text-xs font-bold transition-all border border-panel-border cursor-pointer"
                    type="button"
                    @click="$emit('quickOnboard', plant)"
                  >
                    <Cpu class="size-4 text-brand" />
                    Connect Sensor
                  </button>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>

    <PlantGalleryModal
      v-if="activeGalleryPlant"
      :plant-id="activeGalleryPlant.id"
      :plant-name="activeGalleryPlant.name"
      @close="activeGalleryPlant = null"
    />
  </div>
</template>
