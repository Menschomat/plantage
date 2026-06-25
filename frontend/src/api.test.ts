import { describe, expect, it, vi } from 'vitest'
import { api } from './api'
import { location } from './test/fixtures'
import { mockFetchError, mockFetchJson, mockFetchNoContent } from './test/apiMock'

describe('api client', () => {
  it('sends JSON payloads with content headers for create requests', async () => {
    const created = location({ name: 'Patio' })
    const fetchMock = mockFetchJson(created)

    await expect(api.createLocation({ name: 'Patio', description: null })).resolves.toEqual(created)

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/locations', {
      method: 'POST',
      body: JSON.stringify({ name: 'Patio', description: null }),
      headers: { 'Content-Type': 'application/json' },
    })
  })

  it('returns undefined for no-content delete responses', async () => {
    const fetchMock = mockFetchNoContent()

    await expect(api.deletePlant('plant-1')).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/plants/plant-1', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    })
  })

  it('uses backend error messages from JSON error payloads', async () => {
    mockFetchError({ status: 409, error: 'Conflict', message: 'Location still has plants.' }, {
      status: 409,
      statusText: 'Conflict',
    })

    await expect(api.deleteLocation('location-1')).rejects.toThrow('Location still has plants.')
  })

  it('falls back to status text when an error response is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('nope', {
      status: 500,
      statusText: 'Server Error',
    })))

    await expect(api.listLocations()).rejects.toThrow('500 Server Error')
  })

  it('builds metric list URLs with and without device filters', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    await api.listMetrics()
    await api.listMetrics('device-1')

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/v1/metrics', expect.any(Object))
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/v1/metrics?deviceId=device-1', expect.any(Object))
  })

  it('exercises resource update/delete and assignment endpoints', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(JSON.stringify(location()), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })))
    vi.stubGlobal('fetch', fetchMock)

    await api.updateLocation('location-1', { name: 'Updated', description: null })
    await api.createPlant({ name: 'Basil', species: null, notes: null, locationId: 'location-1' })
    await api.updatePlant('plant-1', { name: 'Basil', species: null, notes: null, locationId: 'location-1' })
    await api.createSensorDevice({ deviceKey: 'esp32', name: 'ESP32', mqttUsername: 'plantage' })
    await api.updateSensorDevice('device-1', { deviceKey: 'esp32', name: 'ESP32', mqttUsername: null })
    await api.rotateSensorDeviceToken('device-1')
    await api.deleteSensorDevice('device-1')
    await api.createMetric({ deviceId: 'device-1', metricKey: 'soil-1', type: 'soil_moisture', name: 'Soil', unit: 'percent' })
    await api.updateMetric('metric-1', { deviceId: 'device-1', metricKey: 'soil-1', type: 'soil_moisture', name: 'Soil', unit: 'percent' })
    await api.listPlantMetrics('plant-1')
    await api.assignMetricToPlant('plant-1', 'metric-1')
    await api.unassignMetricFromPlant('plant-1', 'assignment-1')
    await api.getLatestMetricReading('metric-1')

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/sensor-devices/device-1/token', expect.objectContaining({ method: 'POST' }))
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/plants/plant-1/metrics', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ metricId: 'metric-1' }),
    }))
  })
})
