import { watch } from 'vue'
import { api, type Metric, type MetricPayload } from '../api'
import {
  devices,
  error,
  isMetricModalOpen,
  metricForm,
  metrics,
  notice,
  saving,
} from './plantageState'
import { getDefaultMetricUnit, getMetricKeyPrefix, isKnownMetricType, resolveMetricType, slugify } from '../utils/metricHelpers'
import { metricAssignments } from './selectors'
import { clearMessages, closeModalAfterSave, requestErrorMessage } from './storeHelpers'

export function getNextMetricKey(deviceId: string | null, type: string) {
  const prefix = getMetricKeyPrefix(type)

  if (!deviceId) return `${prefix}-1`

  const prefixLower = prefix.toLowerCase()
  const deviceMetrics = metrics.value.filter(
    (metric) => metric.deviceId === deviceId && metric.metricKey.toLowerCase().startsWith(prefixLower),
  )
  return `${prefix}-${deviceMetrics.length + 1}`
}

export function resetMetricForm(deviceId?: string) {
  metricForm.id = null
  metricForm.deviceId = deviceId ?? devices.value[0]?.id ?? null
  metricForm.metricKey = 'soil-1'
  metricForm.type = 'soil_moisture'
  metricForm.customType = ''
  metricForm.name = ''
  metricForm.unit = 'percent'
  metricForm.plantId = null
}

export function handleMetricNameInput() {
  if (!metricForm.id) {
    metricForm.metricKey = slugify(metricForm.name)
  }
}

export function editMetric(metric: Metric) {
  clearMessages()
  metricForm.id = metric.id
  metricForm.deviceId = metric.deviceId
  metricForm.metricKey = metric.metricKey
  metricForm.name = metric.name
  metricForm.unit = metric.unit

  if (isKnownMetricType(metric.type)) {
    metricForm.type = metric.type
    metricForm.customType = ''
  } else {
    metricForm.type = 'custom'
    metricForm.customType = metric.type
  }

  const assignment = metricAssignments.value[metric.id]
  metricForm.plantId = assignment ? assignment.plantId : null
}

export function createMetricActions(loadData: () => Promise<void>) {
  watch(
    () => [metricForm.type, metricForm.deviceId],
    () => {
      if (metricForm.id === null) {
        const devId = metricForm.deviceId
        const metricType = resolveMetricType(metricForm.type, metricForm.customType)
        metricForm.unit = getDefaultMetricUnit(metricType) || metricForm.unit
        metricForm.metricKey = getNextMetricKey(devId, metricType)
      }
    },
  )

  async function saveMetric() {
    clearMessages()
    saving.value = true
    const payload: MetricPayload = {
      deviceId: metricForm.deviceId,
      metricKey: metricForm.metricKey,
      type: resolveMetricType(metricForm.type, metricForm.customType),
      name: metricForm.name,
      unit: metricForm.unit,
    }

    try {
      let savedMetric: Metric
      if (metricForm.id === null) {
        const created = await api.createMetric(payload)
        metrics.value = [...metrics.value, created]
        savedMetric = created
        notice.value = 'Metric created.'
      } else {
        const updated = await api.updateMetric(metricForm.id, payload)
        metrics.value = metrics.value.map((metric) => (metric.id === updated.id ? updated : metric))
        savedMetric = updated
        notice.value = 'Metric updated.'
      }

      const currentAssignment = metricAssignments.value[savedMetric.id]
      const currentPlantId = currentAssignment ? currentAssignment.plantId : null
      const targetPlantId = metricForm.plantId

      if (currentPlantId !== targetPlantId) {
        if (currentAssignment) {
          await api.unassignMetricFromPlant(currentPlantId!, currentAssignment.assignmentId)
        }
        if (targetPlantId) {
          await api.assignMetricToPlant(targetPlantId, savedMetric.id)
        }
      }

      resetMetricForm()
      await loadData()
    } catch (requestError) {
      error.value = requestErrorMessage(requestError, 'Unable to save metric.')
    } finally {
      saving.value = false
    }
  }

  async function handleSaveMetric() {
    await closeModalAfterSave(saveMetric, () => {
      isMetricModalOpen.value = false
    })
  }

  async function removeMetric(metric: Metric) {
    clearMessages()
    try {
      await api.deleteMetric(metric.id)
      await loadData()
      notice.value = 'Metric deleted.'
    } catch (requestError) {
      error.value = requestErrorMessage(requestError, 'Unable to delete metric.')
    }
  }

  async function removeAssignment(plantId: string, assignmentId: string) {
    clearMessages()
    try {
      await api.unassignMetricFromPlant(plantId, assignmentId)
      notice.value = 'Metric assignment removed.'
      await loadData()
    } catch (requestError) {
      error.value = requestErrorMessage(requestError, 'Unable to remove assignment.')
    }
  }

  return {
    handleSaveMetric,
    removeAssignment,
    removeMetric,
    saveMetric,
  }
}
