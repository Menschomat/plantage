<script setup lang="ts">
import { CirclePlus, Cpu, Leaf, Save, Trash2, X } from '@lucide/vue'
import type { Location, MetricReading, Plant, PlantMetricAssignment } from '../api'
import MetricReadingBadge from '../components/MetricReadingBadge.vue'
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
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-[260px_1fr]">
    <aside class="space-y-4">
      <div class="rounded-2xl border border-[#cbd5c4] bg-white p-4 shadow-sm">
        <div class="mb-3 flex items-center justify-between">
          <h2 class="text-xs font-bold uppercase tracking-wider text-stone-500">Locations</h2>
          <span class="rounded-full bg-[#eef3ea] px-2 py-0.5 text-xs font-bold text-[#1f5635]">
            {{ locations.length }}
          </span>
        </div>
        <div class="space-y-1">
          <button
            class="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors hover:bg-stone-50 cursor-pointer"
            :class="selectedLocationId === 'all' ? 'bg-[#dfe9db] text-[#1f5635]' : 'text-stone-700'"
            type="button"
            @click="$emit('update:selectedLocationId', 'all')"
          >
            <span class="flex items-center gap-2">
              <Leaf class="size-4" />
              All locations
            </span>
            <span class="text-xs bg-stone-100 px-1.5 py-0.5 rounded border border-stone-200 font-mono">{{ plants.length }}</span>
          </button>
          <button
            v-for="location in locations"
            :key="location.id"
            class="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors hover:bg-stone-50 group cursor-pointer"
            :class="selectedLocationId === location.id ? 'bg-[#dfe9db] text-[#1f5635]' : 'text-stone-700'"
            type="button"
            @click="$emit('update:selectedLocationId', location.id)"
          >
            <span class="truncate">{{ location.name }}</span>
            <div class="flex items-center gap-1.5">
              <span class="text-xs bg-stone-100 group-hover:bg-stone-200 px-1.5 py-0.5 rounded border border-stone-200 font-mono">{{ plantCountByLocation[location.id] ?? 0 }}</span>
              <button class="opacity-0 group-hover:opacity-100 p-0.5 text-stone-400 hover:text-stone-700 transition-opacity cursor-pointer" type="button" title="Edit location" @click.stop="$emit('editLocation', location)">
                <Save class="size-3.5" />
              </button>
              <button class="opacity-0 group-hover:opacity-100 p-0.5 text-stone-400 hover:text-red-600 transition-opacity cursor-pointer" type="button" title="Delete location" @click.stop="$emit('deleteLocation', location)">
                <Trash2 class="size-3.5" />
              </button>
            </div>
          </button>
        </div>

        <div class="mt-4 border-t border-stone-100 pt-3">
          <button
            class="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#cbd5c4] py-2 text-xs font-bold text-[#2d6a4f] hover:bg-stone-50 hover:border-[#2d6a4f] transition-all cursor-pointer"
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
        <h2 class="text-lg font-bold text-stone-800">
          {{ selectedLocationId === 'all' ? 'All Plants' : (locations.find((location) => location.id === selectedLocationId)?.name || 'Plants') }}
        </h2>
        <button
          class="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#2d6a4f] px-4 text-sm font-semibold text-white hover:bg-[#1e4d35] shadow-sm transition-colors cursor-pointer"
          type="button"
          @click="$emit('addPlant')"
        >
          <CirclePlus class="size-4" />
          Add Plant
        </button>
      </div>

      <div v-if="filteredPlants.length === 0" class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-white px-6 py-16 text-center shadow-sm">
        <div class="flex size-14 items-center justify-center rounded-full bg-[#eef3ea] text-[#2d6a4f] mb-4">
          <Leaf class="size-7" />
        </div>
        <h3 class="text-base font-bold text-stone-800">No plants found</h3>
        <p class="mt-1 text-sm text-stone-500 max-w-sm">
          {{ selectedLocationId === 'all' ? 'Get started by creating a plant and connecting a wireless moisture metric.' : 'No plants are registered in this location yet.' }}
        </p>
        <div class="mt-6 flex gap-3">
          <button
            v-if="locations.length === 0"
            class="inline-flex items-center gap-1.5 rounded-lg border border-[#cbd5c4] px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
            type="button"
            @click="$emit('addLocation')"
          >
            Add Location
          </button>
          <button
            class="inline-flex items-center gap-1.5 rounded-lg bg-[#2d6a4f] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e4d35] transition-colors cursor-pointer"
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
          class="group relative flex flex-col justify-between rounded-2xl border border-[#cbd5c4] bg-white p-5 shadow-sm hover:shadow-md hover:border-[#b8cab0] transition-all duration-200"
        >
          <div>
            <div class="flex items-start justify-between gap-3">
              <div>
                <h3 class="text-base font-bold text-stone-800 group-hover:text-[#2d6a4f] transition-colors line-clamp-1">{{ plant.name }}</h3>
                <div class="mt-1 flex flex-wrap gap-1.5 items-center text-xs text-stone-500">
                  <span class="font-semibold bg-stone-100 px-1.5 py-0.5 rounded border border-stone-150">{{ plant.locationName }}</span>
                  <span v-if="plant.species" class="italic font-medium">{{ plant.species }}</span>
                </div>
              </div>
              <div class="flex shrink-0 gap-0.5">
                <button class="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors cursor-pointer" type="button" title="Edit plant" @click="$emit('editPlant', plant)">
                  <Save class="size-4" />
                </button>
                <button class="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer" type="button" title="Delete plant" @click="$emit('deletePlant', plant)">
                  <Trash2 class="size-4" />
                </button>
              </div>
            </div>

            <p v-if="plant.notes" class="mt-3 text-xs text-stone-600 bg-stone-50 p-2.5 rounded-xl border border-stone-200/60 line-clamp-3">{{ plant.notes }}</p>

            <div class="mt-4 pt-4 border-t border-stone-100 space-y-2">
              <div
                v-for="assignment in assignmentsByPlant[plant.id] ?? []"
                :key="assignment.id"
                class="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2"
              >
                <div class="flex items-center justify-between text-xs">
                  <div>
                    <div class="font-bold text-stone-800 flex items-center gap-1.5">
                      <span class="relative flex h-2 w-2">
                        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2d6a4f] opacity-75"></span>
                        <span class="relative inline-flex rounded-full h-2 w-2 bg-[#2d6a4f]"></span>
                      </span>
                      {{ assignment.metricName }}
                    </div>
                    <div class="text-stone-500 font-mono mt-0.5 text-xxs">
                      {{ assignment.deviceKey }} · {{ assignment.metricType }}
                    </div>
                  </div>
                  <button class="rounded-md p-1 text-stone-400 hover:bg-stone-200 hover:text-stone-700 cursor-pointer" type="button" title="Remove Assignment" @click="$emit('removeAssignment', plant.id, assignment.id)">
                    <X class="size-3.5" />
                  </button>
                </div>

                <div class="mt-2">
                  <div class="flex items-center justify-between text-[#3d473d] mb-1 font-semibold" style="font-size: 10px;">
                    <span>{{ getMetricLabel(assignment.metricType) }}</span>
                    <MetricReadingBadge :reading="latestReadings[assignment.metricId]" />
                  </div>
                  <div v-if="latestReadings[assignment.metricId] && (assignment.metricType === 'soil_moisture' || assignment.metricType === 'humidity' || latestReadings[assignment.metricId]?.unit === 'percent')" class="h-2 w-full bg-stone-200 rounded-full overflow-hidden border border-stone-300/40">
                    <div
                      class="h-full bg-blue-500 transition-all duration-500"
                      :style="{ width: Math.min(100, Math.max(0, latestReadings[assignment.metricId]?.numericValue ?? 0)) + '%' }"
                    ></div>
                  </div>
                </div>
              </div>

              <div v-if="(assignmentsByPlant[plant.id] ?? []).length === 0" class="pt-1">
                <button
                  class="inline-flex w-full h-9 items-center justify-center gap-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-all border border-stone-200 cursor-pointer"
                  type="button"
                  @click="$emit('quickOnboard', plant)"
                >
                  <Cpu class="size-4 text-[#2d6a4f]" />
                  Connect Sensor
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>
