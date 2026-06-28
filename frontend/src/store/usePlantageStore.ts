import { onMounted } from 'vue'
import { api, type Metric, type Plant } from '../api'
import { createDeviceActions, editDevice, handleDeviceNameInput, resetDeviceForm } from './devicesStore'
import { createLocationDeletion, editLocation, handleSaveLocation, resetLocationForm } from './locationsStore'
import { createMetricActions, editMetric, handleMetricNameInput, resetMetricForm } from './metricsStore'
import { closeOnboarding, createOnboardingActions, showOnboarding, startQuickOnboarding } from './onboardingStore'
import {
  activeTab,
  assignmentsByPlant,
  deviceForm,
  devices,
  error,
  isDeviceModalOpen,
  isLocationModalOpen,
  isMetricModalOpen,
  isPlantModalOpen,
  latestReadings,
  loading,
  locationForm,
  locations,
  metricForm,
  metrics,
  notice,
  onboarding,
  onboardingQr,
  plantForm,
  plants,
  quickOnboarding,
  saving,
  selectedLocationId,
} from './plantageState'
import { createPlantActions, editPlant, resetPlantForm } from './plantsStore'
import {
  filteredPlants,
  metricAssignments,
  metricsByDeviceId,
  plantCountByLocation,
  unassignedMetricsByDevice,
} from './selectors'
import { clearMessages, requestErrorMessage } from './storeHelpers'

async function loadAssignmentsAndReadings(plantData: Plant[], sensorData: Metric[]) {
  const assignmentEntries = await Promise.all(
    plantData.map(async (plant) => [plant.id, await api.listPlantMetrics(plant.id)] as const),
  )
  assignmentsByPlant.value = Object.fromEntries(assignmentEntries)

  const readingEntries = await Promise.all(
    sensorData.map(async (metric) => {
      try {
        return [metric.id, await api.getLatestMetricReading(metric.id)] as const
      } catch {
        return [metric.id, null] as const
      }
    }),
  )
  latestReadings.value = Object.fromEntries(readingEntries)
}

async function loadData() {
  loading.value = true
  clearMessages()
  try {
    const [locationData, plantData, deviceData, sensorData, mqttConfig] = await Promise.all([
      api.listLocations(),
      api.listPlants(),
      api.listSensorDevices(),
      api.listMetrics(),
      api.getMqttConfig().catch(() => null),
    ])
    locations.value = locationData
    plants.value = plantData
    devices.value = deviceData
    metrics.value = sensorData
    plantForm.locationId = plantForm.locationId ?? locationData[0]?.id ?? null
    metricForm.deviceId = metricForm.deviceId ?? deviceData[0]?.id ?? null

    if (mqttConfig) {
      if (!onboarding.mqttHost) onboarding.mqttHost = mqttConfig.mqttHost
      if (!onboarding.mqttPort) onboarding.mqttPort = mqttConfig.mqttPort
      if (!onboarding.mqttUsername) onboarding.mqttUsername = mqttConfig.mqttUsername
      if (!onboarding.mqttPassword) onboarding.mqttPassword = mqttConfig.mqttPassword
    }

    await loadAssignmentsAndReadings(plantData, sensorData)
  } catch (requestError) {
    error.value = requestErrorMessage(requestError, 'Unable to load data.')
  } finally {
    loading.value = false
  }
}

export function usePlantageStore() {
  const removeLocation = createLocationDeletion(loadData)
  const plantActions = createPlantActions(loadData)
  const deviceActions = createDeviceActions(loadData, showOnboarding)
  const metricActions = createMetricActions(loadData)
  const onboardingActions = createOnboardingActions(loadData)

  onMounted(loadData)

  return {
    activeTab,
    assignmentsByPlant,
    closeOnboarding,
    deviceForm,
    devices,
    editDevice,
    editLocation,
    editMetric,
    editPlant,
    error,
    filteredPlants,
    handleDeviceNameInput,
    handleMetricNameInput,
    handleSaveDevice: deviceActions.handleSaveDevice,
    handleSaveLocation,
    handleSaveMetric: metricActions.handleSaveMetric,
    handleSavePlant: plantActions.handleSavePlant,
    isDeviceModalOpen,
    isLocationModalOpen,
    isMetricModalOpen,
    isPlantModalOpen,
    latestReadings,
    loading,
    locationForm,
    locations,
    metricAssignments,
    metricForm,
    metricsByDeviceId,
    notice,
    onboarding,
    onboardingQr,
    plantCountByLocation,
    plantForm,
    plants,
    quickOnboarding,
    removeAssignment: metricActions.removeAssignment,
    removeDevice: deviceActions.removeDevice,
    removeLocation,
    removeMetric: metricActions.removeMetric,
    removePlant: plantActions.removePlant,
    resetDeviceForm,
    resetLocationForm,
    resetMetricForm,
    resetPlantForm,
    rotateDeviceToken: deviceActions.rotateDeviceToken,
    saving,
    selectedLocationId,
    startQuickOnboarding,
    submitQuickOnboarding: onboardingActions.submitQuickOnboarding,
    unassignedMetricsByDevice,
  }
}
