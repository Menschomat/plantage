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
  showQrAdvanced,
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
    s: onboarding.metricKey.trim(),
    t: onboarding.deviceToken,
    n: onboarding.wifiSsid.trim(),
    pw: onboarding.wifiPassword,
  })
  return `http://192.168.4.1/#config=${encodeURIComponent(config)}`
}

async function updateOnboardingQr() {
  if (!onboarding.visible || !onboarding.deviceToken || !onboarding.wifiSsid.trim()) {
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
  const firstMetric = metricsByDeviceId.value[device.id]?.[0]
  onboarding.visible = true
  onboarding.deviceId = device.id
  onboarding.deviceKey = device.deviceKey
  onboarding.deviceName = device.name
  onboarding.deviceToken = deviceToken
  onboarding.metricKey = firstMetric?.metricKey ?? metricForm.metricKey ?? 'soil-1'
  onboarding.mqttUsername = device.mqttUsername ?? ''
  updateOnboardingQr()
}

export function closeOnboarding() {
  onboarding.visible = false
  onboardingQr.value = null
  showQrAdvanced.value = false
}

function selectFirstUnassignedMetric(deviceId: string | null) {
  const unassigned = deviceId ? (unassignedMetricsByDevice.value[deviceId] ?? []) : []
  quickOnboarding.useExistingMetric = unassigned.length > 0
  quickOnboarding.selectedMetricId = unassigned[0]?.id ?? null
}

export function startQuickOnboarding(plant: Plant) {
  clearMessages()
  quickOnboarding.visible = true
  quickOnboarding.plantId = plant.id
  quickOnboarding.plantName = plant.name
  quickOnboarding.useExistingDevice = devices.value.length > 0
  quickOnboarding.selectedDeviceId = devices.value[0]?.id ?? null
  quickOnboarding.newDeviceName = `${plant.name} ESP32`
  quickOnboarding.metricType = 'soil_moisture'
  quickOnboarding.metricCustomType = ''
  quickOnboarding.metricUnit = 'percent'
  quickOnboarding.metricKey = getNextMetricKey(quickOnboarding.selectedDeviceId, 'soil_moisture')
  quickOnboarding.metricName = `${plant.name} Soil Moisture`

  selectFirstUnassignedMetric(quickOnboarding.selectedDeviceId)
}

async function resolveQuickDevice() {
  if (quickOnboarding.useExistingDevice && quickOnboarding.selectedDeviceId) {
    const found = devices.value.find((device) => device.id === quickOnboarding.selectedDeviceId)
    if (!found) throw new Error('Selected device not found.')

    const rotated = await api.rotateSensorDeviceToken(found.id)
    return { device: rotated, deviceToken: rotated.deviceToken }
  }

  const deviceName = quickOnboarding.newDeviceName.trim()
  if (!deviceName) throw new Error('Device name is required.')

  const created = await api.createSensorDevice({
    deviceKey: slugify(deviceName),
    name: deviceName,
    mqttUsername: null,
  })
  return { device: created, deviceToken: created.deviceToken }
}

async function resolveQuickMetric(deviceId: string) {
  if (quickOnboarding.useExistingDevice && quickOnboarding.useExistingMetric && quickOnboarding.selectedMetricId) {
    const foundMetric = metrics.value.find((metric) => metric.id === quickOnboarding.selectedMetricId)
    if (!foundMetric) throw new Error('Selected metric not found.')
    return { metricId: foundMetric.id, metricKey: foundMetric.metricKey }
  }

  const metricPayload: MetricPayload = {
    deviceId,
    metricKey: quickOnboarding.metricKey.trim() || 'soil-1',
    type: resolveMetricType(quickOnboarding.metricType, quickOnboarding.metricCustomType),
    name: quickOnboarding.metricName.trim() || 'Metric',
    unit: quickOnboarding.metricUnit.trim() || 'percent',
  }
  const metric = await api.createMetric(metricPayload)
  return { metricId: metric.id, metricKey: metric.metricKey }
}

export function createOnboardingActions(loadData: () => Promise<void>) {
  watch(
    () => [quickOnboarding.useExistingDevice, quickOnboarding.selectedDeviceId, quickOnboarding.metricType, quickOnboarding.metricCustomType],
    () => {
      const deviceId = quickOnboarding.useExistingDevice ? quickOnboarding.selectedDeviceId : null
      const type = resolveMetricType(quickOnboarding.metricType, quickOnboarding.metricCustomType)
      quickOnboarding.metricKey = getNextMetricKey(deviceId, type)
    },
  )

  watch(
    () => [quickOnboarding.selectedDeviceId, quickOnboarding.useExistingDevice],
    () => {
      if (quickOnboarding.useExistingDevice && quickOnboarding.selectedDeviceId) {
        selectFirstUnassignedMetric(quickOnboarding.selectedDeviceId)
        return
      }
      quickOnboarding.useExistingMetric = false
      quickOnboarding.selectedMetricId = null
    },
  )

  watch(
    () => [quickOnboarding.plantName, quickOnboarding.metricType, quickOnboarding.metricCustomType],
    () => {
      const metricType = resolveMetricType(quickOnboarding.metricType, quickOnboarding.metricCustomType)
      const typeLabel = getMetricFormLabel(metricType)
      quickOnboarding.metricName = `${quickOnboarding.plantName} ${typeLabel}`
      quickOnboarding.metricUnit = getDefaultMetricUnit(metricType)
    },
  )

  watch(
    () => [
      onboarding.visible,
      onboarding.mqttHost,
      onboarding.mqttPort,
      onboarding.mqttUsername,
      onboarding.mqttPassword,
      onboarding.deviceKey,
      onboarding.metricKey,
      onboarding.deviceToken,
      onboarding.wifiSsid,
      onboarding.wifiPassword,
    ],
    () => {
      updateOnboardingQr()
    },
  )

  async function submitQuickOnboarding() {
    if (!quickOnboarding.plantId) return
    quickOnboarding.loading = true
    clearMessages()
    try {
      const { device, deviceToken } = await resolveQuickDevice()
      const { metricId, metricKey } = await resolveQuickMetric(device.id)

      await api.assignMetricToPlant(quickOnboarding.plantId, metricId)
      await loadData()

      quickOnboarding.visible = false
      if (deviceToken) {
        showOnboarding(device, deviceToken)
        onboarding.metricKey = metricKey
        updateOnboardingQr()
      }
      notice.value = 'Sensor successfully set up and assigned to plant!'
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
