import { render, screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { device, metric } from '../test/fixtures'
import OnboardingQrModal from './OnboardingQrModal.vue'
import QuickOnboardingModal from './QuickOnboardingModal.vue'

describe('onboarding modals', () => {
  it('renders unassigned metrics notice when none exist', async () => {
    const user = userEvent.setup()
    const state = quickState()
    const { emitted } = render(QuickOnboardingModal, {
      props: {
        state,
        devices: [],
        unassignedMetricsByDevice: {},
      },
    })

    expect(screen.getByText(/no unassigned sensors found/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /go back/i }))
    expect(emitted().close).toHaveLength(1)
  })

  it('renders device and metric dropdowns and submits', async () => {
    const user = userEvent.setup()
    const state = quickState({
      selectedDeviceId: 'device-1',
      selectedMetricId: 'metric-1',
    })
    const { emitted } = render(QuickOnboardingModal, {
      props: {
        state,
        devices: [device({ id: 'device-1', name: 'Greenhouse ESP32', deviceKey: 'greenhouse-esp32' })],
        unassignedMetricsByDevice: {
          'device-1': [metric({ id: 'metric-1', metricKey: 'soil-1', type: 'soil_moisture' })],
        },
      },
    })

    expect(screen.getByRole('heading', { name: /connect sensor to monstera/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/select device/i)).toHaveValue('device-1')
    expect(screen.getByLabelText(/select metric/i)).toHaveValue('metric-1')
    expect(screen.getByLabelText(/metric display name/i)).toHaveValue('Monstera Soil Moisture')

    await user.click(screen.getByRole('button', { name: /connect sensor/i }))
    expect(emitted().submit).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: /cancel/i }))
    expect(emitted().close).toHaveLength(1)
  })

  it('shows QR setup fields and MQTT settings', async () => {
    const user = userEvent.setup()
    const state = {
      visible: true,
      deviceId: 'device-1',
      deviceKey: 'greenhouse-esp32',
      deviceName: 'Greenhouse ESP32',
      deviceToken: 'token',
      metricKey: 'soil-1',
      mqttHost: 'localhost',
      mqttPort: '1883',
      mqttUsername: '',
      mqttPassword: '',
      wifiSsid: '',
      wifiPassword: '',
    }
    const { emitted } = render(OnboardingQrModal, {
      props: {
        state,
        qrCode: 'data:image/png;base64,abc',
      },
    })

    expect(screen.queryByAltText('ESP32 onboarding QR')).not.toBeInTheDocument()
    expect(screen.getAllByText(/enter ssid, password, mqtt host, and port/i).length).toBeGreaterThan(0)
    expect(screen.getByDisplayValue('token')).toBeInTheDocument()
    expect(screen.getByDisplayValue('greenhouse-esp32')).toBeInTheDocument()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    await user.click(screen.getByRole('button', { name: /copy device token/i }))
    expect(writeText).toHaveBeenCalledWith('token')

    await user.type(screen.getByPlaceholderText(/mywifinetwork/i), 'Garden')
    await user.type(screen.getByPlaceholderText(/wi-fi password/i), 'secret')
    expect(screen.getByAltText('ESP32 onboarding QR')).toBeInTheDocument()
    expect(state.wifiSsid).toBe('Garden')
    expect(state.wifiPassword).toBe('secret')

    expect(screen.getByDisplayValue('localhost')).toBeInTheDocument()
    expect(screen.getByLabelText(/^username/i)).toHaveValue('')

    await user.click(screen.getByRole('button', { name: /done/i }))
    expect(emitted().close).toHaveLength(1)
  })
})

function quickState(overrides = {}) {
  return {
    visible: true,
    plantId: 'plant-1',
    plantName: 'Monstera',
    useExistingDevice: false,
    selectedDeviceId: null,
    newDeviceName: 'Monstera ESP32',
    useExistingMetric: false,
    selectedMetricId: null,
    metricName: 'Monstera Soil Moisture',
    metricKey: 'soil-1',
    metricType: 'soil_moisture',
    metricCustomType: '',
    metricUnit: 'percent',
    loading: false,
    ...overrides,
  }
}
