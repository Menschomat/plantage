import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { device, metric, plant } from '../test/fixtures'
import { createOnboardingActions, closeOnboarding, showOnboarding, startQuickOnboarding } from './onboardingStore'
import {
  devices,
  metrics,
  onboarding,
  onboardingQr,
  quickOnboarding,
} from './plantageState'

vi.mock('qrcode', () => ({
  toDataURL: vi.fn(async (payload: string) => `qr:${payload}`),
}))

describe('onboarding store', () => {
  beforeEach(() => {
    devices.value = []
    metrics.value = []
    quickOnboarding.visible = false
    quickOnboarding.plantId = null
    quickOnboarding.plantName = ''
    quickOnboarding.useExistingDevice = false
    quickOnboarding.selectedDeviceId = null
    quickOnboarding.useExistingMetric = false
    quickOnboarding.selectedMetricId = null
    onboarding.visible = false
    onboarding.deviceToken = ''
    onboarding.deviceKey = ''
    onboarding.deviceName = ''
    onboarding.mqttHost = ''
    onboarding.mqttPort = '1883'
    onboarding.mqttUsername = ''
    onboarding.mqttPassword = ''
    onboarding.wifiSsid = ''
    onboarding.wifiPassword = ''
    onboardingQr.value = null
  })

  it('starts quick onboarding when no devices exist', () => {
    startQuickOnboarding(plant())

    expect(quickOnboarding.visible).toBe(true)
    expect(quickOnboarding.plantId).toBe('plant-1')
    expect(quickOnboarding.selectedDeviceId).toBe(null)
    expect(quickOnboarding.selectedMetricId).toBe(null)
    expect(quickOnboarding.metricName).toBe('Monstera')
  })

  it('selects an existing device and first free metric when available', async () => {
    createOnboardingActions(vi.fn())
    devices.value = [device()]
    metrics.value = [metric()]

    startQuickOnboarding(plant())
    await nextTick()

    expect(quickOnboarding.selectedDeviceId).toBe('device-1')
    expect(quickOnboarding.selectedMetricId).toBe('metric-1')
    expect(quickOnboarding.metricName).toBe('Monstera Soil Moisture')
  })

  it('generates onboarding QR data and persists entered connection fields', async () => {
    showOnboarding(device({ mqttUsername: null }), 'secret-token')
    onboarding.mqttHost = 'localhost'
    onboarding.mqttPort = '1883'
    onboarding.wifiSsid = 'Garden WiFi'
    onboarding.wifiPassword = 'wifi-secret'
    await nextTick()

    expect(onboarding.visible).toBe(true)
    expect(onboardingQr.value).toContain('qr:http://192.168.4.1/#config=')
    expect(onboardingQr.value).toContain(encodeURIComponent('"t":"secret-token"'))
    expect(onboardingQr.value).toContain(encodeURIComponent('"u":""'))
    expect(onboardingQr.value).toContain(encodeURIComponent('"pw":"wifi-secret"'))
    expect(localStorage.getItem('plantage_wifi_ssid')).toBe('Garden WiFi')
    expect(localStorage.getItem('plantage_mqtt_username')).toBeNull()
  })

  it('does not generate onboarding QR until Wi-Fi SSID, password, MQTT host and port are provided', async () => {
    showOnboarding(device({ mqttUsername: null }), 'secret-token')
    await nextTick()

    expect(onboardingQr.value).toBeNull()

    onboarding.wifiSsid = 'Open Network'
    onboarding.wifiPassword = 'secret-password'
    onboarding.mqttHost = 'localhost'
    onboarding.mqttPort = '1883'
    await nextTick()

    expect(onboardingQr.value).toContain(encodeURIComponent('"n":"Open Network"'))
    expect(onboardingQr.value).toContain(encodeURIComponent('"pw":"secret-password"'))
  })

  it('closes onboarding and clears QR state', () => {
    onboarding.visible = true
    onboardingQr.value = 'qr'

    closeOnboarding()

    expect(onboarding.visible).toBe(false)
    expect(onboardingQr.value).toBeNull()
  })

  it('submits quick onboarding by updating metric and creating assignment', async () => {
    const loadData = vi.fn()
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input)
      if (url === '/api/v1/metrics/metric-1') {
        return Promise.resolve(json(metric()))
      }
      if (url === '/api/v1/plants/plant-1/metrics') {
        return Promise.resolve(json({ id: 'assignment-1', plantId: 'plant-1', metricId: 'metric-1' }))
      }
      return Promise.resolve(json({}, { status: 500 }))
    })
    vi.stubGlobal('fetch', fetchMock)
    const { submitQuickOnboarding } = createOnboardingActions(loadData)

    devices.value = [device()]
    metrics.value = [metric()]

    startQuickOnboarding(plant())
    await submitQuickOnboarding()

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/metrics/metric-1', expect.objectContaining({ method: 'PUT' }))
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ name: 'Monstera Soil Moisture' })
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/plants/plant-1/metrics', expect.objectContaining({ method: 'POST' }))
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ metricId: 'metric-1' })
    expect(loadData).toHaveBeenCalled()
    expect(quickOnboarding.visible).toBe(false)
  })
})

function json(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
}
