import type { MetricReading } from '../api'

export const KNOWN_METRIC_TYPES = ['soil_moisture', 'temperature', 'humidity', 'light'] as const

type KnownMetricType = (typeof KNOWN_METRIC_TYPES)[number]

interface MetricTypeConfig {
  label: string
  keyPrefix: string
  unit: string
}

const METRIC_TYPE_CONFIG: Record<KnownMetricType, MetricTypeConfig> = {
  soil_moisture: {
    label: 'Soil Moisture',
    keyPrefix: 'soil',
    unit: 'percent',
  },
  temperature: {
    label: 'Temperature',
    keyPrefix: 'temp',
    unit: 'celsius',
  },
  humidity: {
    label: 'Humidity',
    keyPrefix: 'humid',
    unit: 'percent',
  },
  light: {
    label: 'Ambient Light',
    keyPrefix: 'light',
    unit: 'lux',
  },
}

export function isKnownMetricType(type: string): type is KnownMetricType {
  return KNOWN_METRIC_TYPES.includes(type as KnownMetricType)
}

export function getMetricLabel(type: string) {
  return isKnownMetricType(type)
    ? METRIC_TYPE_CONFIG[type].label
    : capitalize(type).replace('_', ' ')
}

export function getMetricFormLabel(type: string) {
  return type === 'light' ? 'Light' : getMetricLabel(type)
}

export function getMetricKeyPrefix(type: string) {
  return isKnownMetricType(type) ? METRIC_TYPE_CONFIG[type].keyPrefix : 'metric'
}

export function getDefaultMetricUnit(type: string) {
  return isKnownMetricType(type) ? METRIC_TYPE_CONFIG[type].unit : ''
}

export function resolveMetricType(type: string, customType: string) {
  return type === 'custom' ? customType.trim() || 'metric' : type
}

export function slugify(text: string) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '')
}

export function formatReading(reading: MetricReading | null | undefined) {
  if (!reading) {
    return 'No readings'
  }
  return `${reading.numericValue.toFixed(1)} ${reading.unit}`
}

export function formatLastSeen(timestamp: string | null | undefined): string {
  if (!timestamp) return 'Never'
  const date = new Date(timestamp)
  if (isNaN(date.getTime())) return timestamp
  
  const secondsAgo = Math.floor((Date.now() - date.getTime()) / 1000)
  if (secondsAgo < 5) return 'Just now'
  if (secondsAgo < 60) return `${secondsAgo}s ago`
  if (secondsAgo < 3600) return `${Math.floor(secondsAgo / 60)}m ago`
  
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
