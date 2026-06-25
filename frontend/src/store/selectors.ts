import { computed } from 'vue'
import type { Metric } from '../api'
import { assignmentsByPlant, metrics, plants, selectedLocationId } from './plantageState'

export const filteredPlants = computed(() => {
  if (selectedLocationId.value === 'all') {
    return plants.value
  }
  return plants.value.filter((plant) => plant.locationId === selectedLocationId.value)
})

export const plantCountByLocation = computed(() => {
  return plants.value.reduce<Record<string, number>>((counts, plant) => {
    counts[plant.locationId] = (counts[plant.locationId] ?? 0) + 1
    return counts
  }, {})
})

export const metricsByDeviceId = computed(() => {
  return metrics.value.reduce<Record<string, Metric[]>>((byDeviceId, metric) => {
    byDeviceId[metric.deviceId] = [...(byDeviceId[metric.deviceId] ?? []), metric]
    return byDeviceId
  }, {})
})

export const unassignedMetrics = computed(() => {
  const assignedIds = new Set<string>()
  for (const plantId in assignmentsByPlant.value) {
    for (const assignment of assignmentsByPlant.value[plantId]) {
      assignedIds.add(assignment.metricId)
    }
  }
  return metrics.value.filter((metric) => !assignedIds.has(metric.id))
})

export const unassignedMetricsByDevice = computed(() => {
  const byDevice: Record<string, Metric[]> = {}
  for (const metric of unassignedMetrics.value) {
    byDevice[metric.deviceId] = [...(byDevice[metric.deviceId] ?? []), metric]
  }
  return byDevice
})

export const metricAssignments = computed(() => {
  const map: Record<string, { plantId: string; assignmentId: string; plantName: string }> = {}
  for (const plantId in assignmentsByPlant.value) {
    const plant = plants.value.find((currentPlant) => currentPlant.id === plantId)
    const plantName = plant ? plant.name : 'Unknown Plant'
    for (const assignment of assignmentsByPlant.value[plantId]) {
      map[assignment.metricId] = { plantId, assignmentId: assignment.id, plantName }
    }
  }
  return map
})
