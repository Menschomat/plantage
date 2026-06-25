import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { device, location, metric, plant } from '../test/fixtures'
import {
  mockFetchJson,
  mockFetchNoContent,
} from '../test/apiMock'
import { createDeviceActions, editDevice, handleDeviceNameInput, resetDeviceForm } from './devicesStore'
import { editLocation, handleSaveLocation, resetLocationForm } from './locationsStore'
import { createMetricActions, editMetric, getNextMetricKey, handleMetricNameInput, resetMetricForm } from './metricsStore'
import {
  deviceForm,
  devices,
  error,
  isLocationModalOpen,
  isMetricModalOpen,
  locationForm,
  metricForm,
  metrics,
  notice,
  plantForm,
  plants,
} from './plantageState'
import { createPlantActions, editPlant, resetPlantForm } from './plantsStore'

describe('entity stores', () => {
  it('creates a location, updates plant form defaults, and closes its modal', async () => {
    isLocationModalOpen.value = true
    locationForm.name = 'Patio'
    locationForm.description = '  Sunny spot  '
    const created = location({ id: 'location-2', name: 'Patio', description: 'Sunny spot' })
    const fetchMock = mockFetchJson(created)

    await handleSaveLocation()

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/locations', expect.objectContaining({
      body: JSON.stringify({ name: 'Patio', description: 'Sunny spot' }),
    }))
    expect(isLocationModalOpen.value).toBe(false)
    expect(plantForm.locationId).toBe('location-2')
    expect(notice.value).toBe('Location created.')
  })

  it('edits and resets location, plant, and device forms', () => {
    editLocation(location({ description: null }))
    expect(locationForm).toMatchObject({ id: 'location-1', name: 'Greenhouse', description: '' })
    resetLocationForm()
    expect(locationForm).toMatchObject({ id: null, name: '', description: '' })

    editPlant(plant({ species: null, notes: null }))
    expect(plantForm).toMatchObject({ id: 'plant-1', species: '', notes: '', locationId: 'location-1' })

    editDevice(device({ mqttUsername: null }))
    expect(deviceForm).toMatchObject({ id: 'device-1', mqttUsername: '' })
    resetDeviceForm()
    expect(deviceForm).toMatchObject({ id: null, deviceKey: '', name: '', mqttUsername: '' })
  })

  it('generates device and metric keys from names while creating new records', () => {
    resetDeviceForm()
    deviceForm.name = 'Living Room ESP32!'
    handleDeviceNameInput()
    expect(deviceForm.deviceKey).toBe('living-room-esp32')

    resetMetricForm()
    metricForm.name = 'Moisture Pin 1'
    handleMetricNameInput()
    expect(metricForm.metricKey).toBe('moisture-pin-1')
  })

  it('calculates next metric keys per device and type', () => {
    metrics.value = [
      metric({ metricKey: 'soil-1' }),
      metric({ id: 'metric-2', metricKey: 'soil-2' }),
      metric({ id: 'metric-3', metricKey: 'temp-1', type: 'temperature' }),
    ]

    expect(getNextMetricKey('device-1', 'soil_moisture')).toBe('soil-3')
    expect(getNextMetricKey('device-1', 'temperature')).toBe('temp-2')
    expect(getNextMetricKey(null, 'humidity')).toBe('humid-1')
  })

  it('updates metric defaults when type changes and populates custom edit state', async () => {
    const loadData = vi.fn()
    metrics.value = []
    createMetricActions(loadData)
    resetMetricForm('device-1')

    metricForm.type = 'temperature'
    await nextTick()

    expect(metricForm.unit).toBe('celsius')
    expect(metricForm.metricKey).toBe('temp-1')

    editMetric(metric({ type: 'ph_level', unit: 'ph' }))
    expect(metricForm.type).toBe('custom')
    expect(metricForm.customType).toBe('ph_level')
  })

  it('deletes metrics through the API and reloads data', async () => {
    const loadData = vi.fn()
    const { removeMetric } = createMetricActions(loadData)
    const fetchMock = mockFetchNoContent()

    await removeMetric(metric())

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/metrics/metric-1', expect.objectContaining({ method: 'DELETE' }))
    expect(loadData).toHaveBeenCalled()
    expect(notice.value).toBe('Metric deleted.')
  })

  it('creates, updates, and deletes plants with normalized optional fields', async () => {
    const loadData = vi.fn()
    const { handleSavePlant, removePlant } = createPlantActions(loadData)
    plantForm.id = null
    plantForm.name = 'Basil'
    plantForm.species = '  '
    plantForm.notes = 'Kitchen herb'
    plantForm.locationId = 'location-1'
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(plant({ id: 'plant-2', name: 'Basil' })), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(JSON.stringify(plant({ id: 'plant-2', name: 'Thai Basil' })), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)

    await handleSavePlant()
    plantForm.id = 'plant-2'
    plantForm.name = 'Thai Basil'
    await handleSavePlant()
    await removePlant(plant({ id: 'plant-2' }))

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/plants', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ name: 'Basil', species: null, notes: 'Kitchen herb', locationId: 'location-1' }),
    }))
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/plants/plant-2', expect.objectContaining({ method: 'PUT' }))
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/plants/plant-2', expect.objectContaining({ method: 'DELETE' }))
    expect(loadData).toHaveBeenCalledTimes(3)
  })

  it('creates, updates, rotates, and deletes devices', async () => {
    const loadData = vi.fn()
    const showOnboarding = vi.fn()
    const { handleSaveDevice, removeDevice, rotateDeviceToken } = createDeviceActions(loadData, showOnboarding)
    deviceForm.id = null
    deviceForm.deviceKey = 'greenhouse-esp32'
    deviceForm.name = 'Greenhouse ESP32'
    deviceForm.mqttUsername = ''
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(device({ deviceToken: 'new-token' })), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(JSON.stringify(device({ name: 'Updated ESP32' })), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(JSON.stringify(device({ deviceToken: 'rotated-token' })), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)

    await handleSaveDevice()
    deviceForm.id = 'device-1'
    deviceForm.deviceKey = 'updated-esp32'
    deviceForm.name = 'Updated ESP32'
    await handleSaveDevice()
    await rotateDeviceToken(device())
    await removeDevice(device())

    expect(showOnboarding).toHaveBeenCalledWith(expect.objectContaining({ id: 'device-1' }), 'new-token')
    expect(showOnboarding).toHaveBeenCalledWith(expect.objectContaining({ id: 'device-1' }), 'rotated-token')
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/sensor-devices', expect.objectContaining({
      body: JSON.stringify({ deviceKey: 'greenhouse-esp32', name: 'Greenhouse ESP32', mqttUsername: null }),
    }))
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/sensor-devices/device-1', expect.objectContaining({ method: 'DELETE' }))
    expect(loadData).toHaveBeenCalledTimes(1)
  })

  it('reports save errors without closing modals', async () => {
    isMetricModalOpen.value = true
    metricForm.deviceId = 'device-1'
    metricForm.name = 'Soil'
    metricForm.metricKey = 'soil-1'
    metricForm.unit = 'percent'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: 'Duplicate metric key.' }), {
      status: 409,
      statusText: 'Conflict',
      headers: { 'Content-Type': 'application/json' },
    })))
    const { handleSaveMetric } = createMetricActions(vi.fn())

    await handleSaveMetric()

    expect(error.value).toBe('Duplicate metric key.')
    expect(isMetricModalOpen.value).toBe(true)
  })
})
