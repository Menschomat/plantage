import { describe, expect, it } from 'vitest'
import { reading } from '../test/fixtures'
import {
  formatReading,
  formatLastSeen,
  getDefaultMetricUnit,
  getMetricFormLabel,
  getMetricKeyPrefix,
  getMetricLabel,
  isKnownMetricType,
  resolveMetricType,
  slugify,
} from './metricHelpers'

describe('metricHelpers', () => {
  it('labels known and custom metric types for display', () => {
    expect(getMetricLabel('soil_moisture')).toBe('Soil Moisture')
    expect(getMetricLabel('temperature')).toBe('Temperature')
    expect(getMetricLabel('light')).toBe('Ambient Light')
    expect(getMetricLabel('ph_level')).toBe('Ph level')
    expect(getMetricFormLabel('light')).toBe('Light')
  })

  it('returns metric defaults used by forms and key generation', () => {
    expect(isKnownMetricType('humidity')).toBe(true)
    expect(isKnownMetricType('ph_level')).toBe(false)
    expect(getMetricKeyPrefix('soil_moisture')).toBe('soil')
    expect(getMetricKeyPrefix('temperature')).toBe('temp')
    expect(getMetricKeyPrefix('custom')).toBe('metric')
    expect(getDefaultMetricUnit('humidity')).toBe('percent')
    expect(getDefaultMetricUnit('light')).toBe('lux')
    expect(getDefaultMetricUnit('custom')).toBe('')
  })

  it('resolves custom metric types with a safe fallback', () => {
    expect(resolveMetricType('custom', 'ph_level')).toBe('ph_level')
    expect(resolveMetricType('custom', '  ')).toBe('metric')
    expect(resolveMetricType('temperature', 'ignored')).toBe('temperature')
  })

  it('slugifies user-provided names into stable keys', () => {
    expect(slugify(' Living Room ESP32!! ')).toBe('living-room-esp32')
    expect(slugify('Soil   Sensor---One')).toBe('soil-sensor-one')
  })

  it('formats readings and missing data for cards', () => {
    expect(formatReading(null)).toBe('No readings')
    expect(formatReading(reading({ numericValue: 42.44, unit: 'percent' }))).toBe('42.4 percent')
  })

  it('formats last seen timestamp strings', () => {
    expect(formatLastSeen(null)).toBe('Never')
    expect(formatLastSeen(undefined)).toBe('Never')
    expect(formatLastSeen(new Date().toISOString())).toBe('Just now')
  })
})
