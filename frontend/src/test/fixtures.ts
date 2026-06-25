import type {
  Location,
  Metric,
  MetricReading,
  Plant,
  PlantMetricAssignment,
  SensorDevice,
} from '../api'

const now = '2026-06-25T10:00:00Z'

export const location = (overrides: Partial<Location> = {}): Location => ({
  id: 'location-1',
  name: 'Greenhouse',
  description: 'Warm room',
  createdAt: now,
  updatedAt: now,
  ...overrides,
})

export const plant = (overrides: Partial<Plant> = {}): Plant => ({
  id: 'plant-1',
  name: 'Monstera',
  species: 'Monstera deliciosa',
  notes: 'Bright indirect light',
  locationId: 'location-1',
  locationName: 'Greenhouse',
  createdAt: now,
  updatedAt: now,
  ...overrides,
})

export const device = (overrides: Partial<SensorDevice> = {}): SensorDevice => ({
  id: 'device-1',
  deviceKey: 'greenhouse-esp32',
  name: 'Greenhouse ESP32',
  mqttUsername: null,
  deviceToken: null,
  lastSeenAt: null,
  createdAt: now,
  updatedAt: now,
  ...overrides,
})

export const metric = (overrides: Partial<Metric> = {}): Metric => ({
  id: 'metric-1',
  deviceId: 'device-1',
  deviceKey: 'greenhouse-esp32',
  metricKey: 'soil-1',
  type: 'soil_moisture',
  name: 'Soil Moisture',
  unit: 'percent',
  createdAt: now,
  updatedAt: now,
  ...overrides,
})

export const assignment = (overrides: Partial<PlantMetricAssignment> = {}): PlantMetricAssignment => ({
  id: 'assignment-1',
  plantId: 'plant-1',
  metricId: 'metric-1',
  metricName: 'Soil Moisture',
  metricType: 'soil_moisture',
  deviceKey: 'greenhouse-esp32',
  createdAt: now,
  ...overrides,
})

export const reading = (overrides: Partial<MetricReading> = {}): MetricReading => ({
  id: 'reading-1',
  metricId: 'metric-1',
  metricKey: 'soil-1',
  metricType: 'soil_moisture',
  measuredAt: now,
  receivedAt: now,
  rawValue: 42,
  numericValue: 42.4,
  unit: 'percent',
  ...overrides,
})
