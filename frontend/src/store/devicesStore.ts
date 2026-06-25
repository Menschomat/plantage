import { api, type SensorDevice, type SensorDevicePayload } from '../api'
import { deviceForm, devices, error, isDeviceModalOpen, metricForm, notice, saving } from './plantageState'
import { slugify } from '../utils/metricHelpers'
import { clearMessages, closeModalAfterSave, normalize, requestErrorMessage } from './storeHelpers'

export function resetDeviceForm() {
  deviceForm.id = null
  deviceForm.deviceKey = ''
  deviceForm.name = ''
  deviceForm.mqttUsername = ''
}

export function handleDeviceNameInput() {
  if (!deviceForm.id) {
    deviceForm.deviceKey = slugify(deviceForm.name)
  }
}

export function editDevice(device: SensorDevice) {
  clearMessages()
  deviceForm.id = device.id
  deviceForm.deviceKey = device.deviceKey
  deviceForm.name = device.name
  deviceForm.mqttUsername = device.mqttUsername ?? ''
}

export function createDeviceActions(
  loadData: () => Promise<void>,
  showOnboarding: (device: SensorDevice, deviceToken: string) => void,
) {
  async function saveDevice() {
    clearMessages()
    saving.value = true
    const payload: SensorDevicePayload = {
      deviceKey: deviceForm.deviceKey,
      name: deviceForm.name,
      mqttUsername: normalize(deviceForm.mqttUsername),
    }

    try {
      if (deviceForm.id === null) {
        const created = await api.createSensorDevice(payload)
        devices.value = [...devices.value, created]
        metricForm.deviceId = metricForm.deviceId ?? created.id
        if (created.deviceToken) {
          showOnboarding(created, created.deviceToken)
        }
        notice.value = 'Device created.'
      } else {
        const updated = await api.updateSensorDevice(deviceForm.id, payload)
        devices.value = devices.value.map((device) => (device.id === updated.id ? updated : device))
        notice.value = 'Device updated.'
      }
      resetDeviceForm()
    } catch (requestError) {
      error.value = requestErrorMessage(requestError, 'Unable to save device.')
    } finally {
      saving.value = false
    }
  }

  async function handleSaveDevice() {
    await closeModalAfterSave(saveDevice, () => {
      isDeviceModalOpen.value = false
    })
  }

  async function rotateDeviceToken(device: SensorDevice) {
    clearMessages()
    saving.value = true
    try {
      const updated = await api.rotateSensorDeviceToken(device.id)
      devices.value = devices.value.map((current) => (current.id === updated.id ? updated : current))
      if (updated.deviceToken) {
        showOnboarding(updated, updated.deviceToken)
      }
      notice.value = 'New setup token generated. Update the ESP32 with this QR/token.'
    } catch (requestError) {
      error.value = requestErrorMessage(requestError, 'Unable to rotate token.')
    } finally {
      saving.value = false
    }
  }

  async function removeDevice(device: SensorDevice) {
    clearMessages()
    try {
      await api.deleteSensorDevice(device.id)
      await loadData()
      notice.value = 'Device deleted.'
    } catch (requestError) {
      error.value = requestErrorMessage(requestError, 'Unable to delete device.')
    }
  }

  return {
    handleSaveDevice,
    removeDevice,
    rotateDeviceToken,
    saveDevice,
  }
}
