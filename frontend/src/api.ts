export interface Location {
  id: string
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface Plant {
  id: string
  name: string
  species: string | null
  notes: string | null
  locationId: string
  locationName: string
  createdAt: string
  updatedAt: string
}

export interface SensorDevice {
  id: string
  deviceKey: string
  name: string
  mqttUsername: string | null
  deviceToken: string | null
  lastSeenAt: string | null
  createdAt: string
  updatedAt: string
}

export interface Metric {
  id: string
  deviceId: string
  deviceKey: string
  metricKey: string
  type: string
  name: string
  unit: string
  createdAt: string
  updatedAt: string
}

export interface PlantMetricAssignment {
  id: string
  plantId: string
  metricId: string
  metricName: string
  metricType: string
  deviceKey: string
  createdAt: string
}

export interface MetricReading {
  id: string
  metricId: string
  metricKey: string
  metricType: string
  measuredAt: string
  receivedAt: string
  rawValue: number | null
  numericValue: number
  unit: string
}

export interface DeviceSnapshot {
  id: string
  deviceId: string
  deviceKey: string
  imageUrl: string
  capturedAt: string
  createdAt: string
}

export interface LocationPayload {
  name: string
  description: string | null
}

export interface PlantPayload {
  name: string
  species: string | null
  notes: string | null
  locationId: string | null
}

export interface SensorDevicePayload {
  deviceKey: string
  name: string
  mqttUsername: string | null
}

export interface MetricPayload {
  deviceId: string | null
  metricKey: string
  type: string
  name: string
  unit: string
}

export interface MqttConfig {
  mqttHost: string
  mqttPort: string
  mqttUsername: string
  mqttPassword: string
}

interface ApiError {
  status: number
  error: string
  message: string
}

const jsonHeaders = {
  'Content-Type': 'application/json',
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...jsonHeaders,
      ...options.headers,
    },
  })

  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`
    try {
      const body = (await response.json()) as ApiError
      message = body.message || body.error || message
    } catch {
      // Keep the HTTP status text if the response is not JSON.
    }
    throw new Error(message)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export const api = {
  listLocations: () => request<Location[]>('/api/v1/locations'),
  createLocation: (payload: LocationPayload) =>
    request<Location>('/api/v1/locations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateLocation: (id: string, payload: LocationPayload) =>
    request<Location>(`/api/v1/locations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteLocation: (id: string) =>
    request<void>(`/api/v1/locations/${id}`, {
      method: 'DELETE',
    }),
  listPlants: () => request<Plant[]>('/api/v1/plants'),
  createPlant: (payload: PlantPayload) =>
    request<Plant>('/api/v1/plants', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePlant: (id: string, payload: PlantPayload) =>
    request<Plant>(`/api/v1/plants/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deletePlant: (id: string) =>
    request<void>(`/api/v1/plants/${id}`, {
      method: 'DELETE',
    }),
  listSensorDevices: () => request<SensorDevice[]>('/api/v1/sensor-devices'),
  createSensorDevice: (payload: SensorDevicePayload) =>
    request<SensorDevice>('/api/v1/sensor-devices', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSensorDevice: (id: string, payload: SensorDevicePayload) =>
    request<SensorDevice>(`/api/v1/sensor-devices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  rotateSensorDeviceToken: (id: string) =>
    request<SensorDevice>(`/api/v1/sensor-devices/${id}/token`, {
      method: 'POST',
    }),
  deleteSensorDevice: (id: string) =>
    request<void>(`/api/v1/sensor-devices/${id}`, {
      method: 'DELETE',
    }),
  listMetrics: (deviceId?: string) =>
    request<Metric[]>(deviceId ? `/api/v1/metrics?deviceId=${deviceId}` : '/api/v1/metrics'),
  createMetric: (payload: MetricPayload) =>
    request<Metric>('/api/v1/metrics', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMetric: (id: string, payload: MetricPayload) =>
    request<Metric>(`/api/v1/metrics/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteMetric: (id: string) =>
    request<void>(`/api/v1/metrics/${id}`, {
      method: 'DELETE',
    }),
  listPlantMetrics: (plantId: string) =>
    request<PlantMetricAssignment[]>(`/api/v1/plants/${plantId}/metrics`),
  assignMetricToPlant: (plantId: string, metricId: string) =>
    request<PlantMetricAssignment>(`/api/v1/plants/${plantId}/metrics`, {
      method: 'POST',
      body: JSON.stringify({ metricId }),
    }),
  unassignMetricFromPlant: (plantId: string, assignmentId: string) =>
    request<void>(`/api/v1/plants/${plantId}/metrics/${assignmentId}`, {
      method: 'DELETE',
    }),
  getLatestMetricReading: (metricId: string) =>
    request<MetricReading>(`/api/v1/metrics/${metricId}/readings/latest`),
  getDeviceSnapshots: (deviceId: string) =>
    request<DeviceSnapshot[]>(`/api/v1/sensor-devices/${deviceId}/snapshots`),
  getPlantSnapshots: async (plantId: string) => {
    // Fetch plant metric assignments to find associated device
    const assignments = await request<PlantMetricAssignment[]>(`/api/v1/plants/${plantId}/metrics`)
    if (assignments.length === 0) return []
    // Fetch metrics to find deviceId
    const allMetrics = await request<Metric[]>('/api/v1/metrics')
    const linkedMetricIds = new Set(assignments.map((a) => a.metricId))
    const linkedDeviceIds = new Set(allMetrics.filter((m) => linkedMetricIds.has(m.id)).map((m) => m.deviceId))
    const results: DeviceSnapshot[] = []
    for (const devId of linkedDeviceIds) {
      const snaps = await request<DeviceSnapshot[]>(`/api/v1/sensor-devices/${devId}/snapshots`)
      results.push(...snaps)
    }
    return results.sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))
  },
}
