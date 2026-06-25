import * as QRCodeLib from 'qrcode'
import { watch } from 'vue'
import { api, type MetricPayload, type Plant, type SensorDevice } from '../api'
import {
  devices,
  error,
  metricForm,
  metrics,
  notice,
  onboarding,
  onboardingQr,
  quickOnboarding,
} from './plantageState'
import { getDefaultMetricUnit, getMetricFormLabel, resolveMetricType, slugify } from '../utils/metricHelpers'
import { metricsByDeviceId, unassignedMetricsByDevice } from './selectors'
import { clearMessages } from './storeHelpers'
import { getNextMetricKey } from './metricsStore'

function persistOptionalValue(key: string, value: string) {
  const normalized = value.trim()
  if (normalized) {
    localStorage.setItem(key, value)
    return
  }

  localStorage.removeItem(key)
}

function onboardingPayload() {
  persistOptionalValue('plantage_mqtt_host', onboarding.mqttHost)
  persistOptionalValue('plantage_mqtt_port', onboarding.mqttPort)
  persistOptionalValue('plantage_mqtt_username', onboarding.mqttUsername)
  persistOptionalValue('plantage_mqtt_password', onboarding.mqttPassword)
  persistOptionalValue('plantage_wifi_ssid', onboarding.wifiSsid)
  persistOptionalValue('plantage_wifi_password', onboarding.wifiPassword)

  const config = JSON.stringify({
    h: onboarding.mqttHost.trim(),
    p: Number(onboarding.mqttPort || '1883'),
    u: onboarding.mqttUsername.trim(),
    w: onboarding.mqttPassword,
    d: onboarding.deviceKey.trim(),
    t: onboarding.deviceToken,
    n: onboarding.wifiSsid.trim(),
    pw: onboarding.wifiPassword,
  })
  return `http://192.168.4.1/#config=${encodeURIComponent(config)}`
}

async function updateOnboardingQr() {
  if (
    !onboarding.visible ||
    !onboarding.deviceToken ||
    !onboarding.wifiSsid.trim() ||
    !onboarding.wifiPassword.trim() ||
    !onboarding.mqttHost.trim() ||
    !onboarding.mqttPort.trim()
  ) {
    onboardingQr.value = null
    return
  }

  onboardingQr.value = await QRCodeLib.toDataURL(onboardingPayload(), {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 240,
  })
}

export function showOnboarding(device: SensorDevice, deviceToken: string) {
  onboarding.visible = true
  onboarding.deviceId = device.id
  onboarding.deviceKey = device.deviceKey
  onboarding.deviceName = device.name
  onboarding.deviceToken = deviceToken
  onboarding.mqttUsername = device.mqttUsername ?? ''
  updateOnboardingQr()
}

export function closeOnboarding() {
  onboarding.visible = false
  onboardingQr.value = null
}

function selectFirstUnassignedMetric(deviceId: string | null) {
  const unassigned = deviceId ? (unassignedMetricsByDevice.value[deviceId] ?? []) : []
  quickOnboarding.selectedMetricId = unassigned[0]?.id ?? null
}

export function startQuickOnboarding(plant: Plant) {
  clearMessages()
  quickOnboarding.visible = true
  quickOnboarding.plantId = plant.id
  quickOnboarding.plantName = plant.name

  // Find the first device that has unassigned metrics
  const availableDevices = devices.value.filter((device) => {
    const list = unassignedMetricsByDevice.value[device.id] ?? []
    return list.length > 0
  })

  quickOnboarding.selectedDeviceId = availableDevices[0]?.id ?? null
  selectFirstUnassignedMetric(quickOnboarding.selectedDeviceId)

  if (quickOnboarding.selectedMetricId) {
    const foundMetric = metrics.value.find((m) => m.id === quickOnboarding.selectedMetricId)
    const typeLabel = foundMetric ? getMetricFormLabel(foundMetric.type) : 'Soil Moisture'
    quickOnboarding.metricName = `${plant.name} ${typeLabel}`
  } else {
    quickOnboarding.metricName = plant.name
  }
}

export function createOnboardingActions(loadData: () => Promise<void>) {
  watch(
    () => quickOnboarding.selectedDeviceId,
    (deviceId) => {
      selectFirstUnassignedMetric(deviceId)
    }
  )

  watch(
    () => quickOnboarding.selectedMetricId,
    (metricId) => {
      if (!metricId) {
        quickOnboarding.metricName = ''
        return
      }
      const foundMetric = metrics.value.find((m) => m.id === metricId)
      if (foundMetric) {
        const typeLabel = getMetricFormLabel(foundMetric.type)
        quickOnboarding.metricName = `${quickOnboarding.plantName} ${typeLabel}`
      }
    }
  )

  watch(
    () => [
      onboarding.visible,
      onboarding.mqttHost,
      onboarding.mqttPort,
      onboarding.mqttUsername,
      onboarding.mqttPassword,
      onboarding.deviceKey,
      onboarding.deviceToken,
      onboarding.wifiSsid,
      onboarding.wifiPassword,
    ],
    () => {
      updateOnboardingQr()
    },
  )

  async function submitQuickOnboarding() {
    if (!quickOnboarding.plantId || !quickOnboarding.selectedMetricId) return
    quickOnboarding.loading = true
    clearMessages()
    try {
      const metricId = quickOnboarding.selectedMetricId
      const foundMetric = metrics.value.find((m) => m.id === metricId)
      if (!foundMetric) throw new Error('Selected metric not found.')

      const payload: MetricPayload = {
        deviceId: foundMetric.deviceId,
        metricKey: foundMetric.metricKey,
        type: foundMetric.type,
        name: quickOnboarding.metricName.trim() || foundMetric.name,
        unit: foundMetric.unit,
      }

      await api.updateMetric(metricId, payload)
      await api.assignMetricToPlant(quickOnboarding.plantId, metricId)
      await loadData()

      quickOnboarding.visible = false
      notice.value = 'Sensor successfully assigned to plant!'
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to connect metric.'
    } finally {
      quickOnboarding.loading = false
    }
  }

  return {
    submitQuickOnboarding,
  }
}
