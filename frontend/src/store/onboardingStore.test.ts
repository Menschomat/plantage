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
  showQrAdvanced,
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
    onboarding.metricKey = 'soil-1'
    onboarding.mqttHost = ''
    onboarding.mqttPort = '1883'
    onboarding.mqttUsername = ''
    onboarding.mqttPassword = ''
    onboarding.wifiSsid = ''
    onboarding.wifiPassword = ''
    onboardingQr.value = null
  })

  it('starts quick onboarding with a new device when no devices exist', () => {
    startQuickOnboarding(plant())

    expect(quickOnboarding.visible).toBe(true)
    expect(quickOnboarding.plantId).toBe('plant-1')
    expect(quickOnboarding.useExistingDevice).toBe(false)
    expect(quickOnboarding.newDeviceName).toBe('Monstera ESP32')
    expect(quickOnboarding.metricName).toBe('Monstera Soil Moisture')
  })

  it('selects an existing device and first free metric when available', async () => {
    createOnboardingActions(vi.fn())
    devices.value = [device()]
    metrics.value = [metric()]

    startQuickOnboarding(plant())
    await nextTick()

    expect(quickOnboarding.useExistingDevice).toBe(true)
    expect(quickOnboarding.selectedDeviceId).toBe('device-1')
    expect(quickOnboarding.useExistingMetric).toBe(true)
    expect(quickOnboarding.selectedMetricId).toBe('metric-1')
  })

  it('generates onboarding QR data and persists entered connection fields', async () => {
    metrics.value = [metric({ metricKey: 'soil-2' })]

    showOnboarding(device({ mqttUsername: null }), 'secret-token')
    onboarding.mqttHost = 'localhost'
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

  it('does not generate onboarding QR until Wi-Fi SSID is provided', async () => {
    showOnboarding(device({ mqttUsername: null }), 'secret-token')
    await nextTick()

    expect(onboardingQr.value).toBeNull()

    onboarding.wifiSsid = 'Open Network'
    await nextTick()

    expect(onboardingQr.value).toContain(encodeURIComponent('"n":"Open Network"'))
    expect(onboardingQr.value).toContain(encodeURIComponent('"pw":""'))
  })

  it('closes onboarding and clears QR/advanced state', () => {
    onboarding.visible = true
    onboardingQr.value = 'qr'
    showQrAdvanced.value = true

    closeOnboarding()

    expect(onboarding.visible).toBe(false)
    expect(onboardingQr.value).toBeNull()
    expect(showQrAdvanced.value).toBe(false)
  })

  it('submits quick onboarding by creating device, metric, and assignment', async () => {
    const loadData = vi.fn()
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input)
      if (url === '/api/v1/sensor-devices') {
        return Promise.resolve(json(device({ deviceToken: 'created-token' })))
      }
      if (url === '/api/v1/metrics') {
        return Promise.resolve(json(metric()))
      }
      if (url === '/api/v1/plants/plant-1/metrics') {
        return Promise.resolve(json({ id: 'assignment-1', plantId: 'plant-1', metricId: 'metric-1' }))
      }
      return Promise.resolve(json({}, { status: 500 }))
    })
    vi.stubGlobal('fetch', fetchMock)
    const { submitQuickOnboarding } = createOnboardingActions(loadData)

    startQuickOnboarding(plant())
    await submitQuickOnboarding()

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/sensor-devices', expect.objectContaining({ method: 'POST' }))
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ mqttUsername: null })
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/metrics', expect.objectContaining({ method: 'POST' }))
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/plants/plant-1/metrics', expect.objectContaining({ method: 'POST' }))
    expect(loadData).toHaveBeenCalled()
    expect(quickOnboarding.visible).toBe(false)
    expect(onboarding.visible).toBe(true)
  })
})

function json(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
}
