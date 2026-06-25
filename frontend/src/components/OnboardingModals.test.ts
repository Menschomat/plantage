import { render, screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { device, metric } from '../test/fixtures'
import OnboardingQrModal from './OnboardingQrModal.vue'
import QuickOnboardingModal from './QuickOnboardingModal.vue'

describe('onboarding modals', () => {
  it('renders new-device quick onboarding and submits', async () => {
    const user = userEvent.setup()
    const state = quickState({ useExistingDevice: false })
    const { emitted } = render(QuickOnboardingModal, {
      props: {
        state,
        devices: [],
        unassignedMetricsByDevice: {},
      },
    })

    expect(screen.getByRole('heading', { name: /connect sensor to monstera/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/device display name/i)).toHaveValue('Monstera ESP32')
    expect(screen.getByLabelText(/metric type/i)).toHaveValue('soil_moisture')

    await user.click(screen.getByRole('button', { name: /create sensor setup/i }))
    expect(emitted().submit).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: /cancel/i }))
    expect(emitted().close).toHaveLength(1)
  })

  it('renders custom quick onboarding fields and loading state', async () => {
    const state = quickState({
      metricType: 'custom',
      metricCustomType: 'ph_level',
      loading: true,
    })
    render(QuickOnboardingModal, {
      props: {
        state,
        devices: [],
        unassignedMetricsByDevice: {},
      },
    })

    expect(screen.getByPlaceholderText(/ph_level/i)).toHaveValue('ph_level')
    expect(screen.getByRole('button', { name: /setting up/i })).toBeDisabled()
  })

  it('renders existing device and free metric choices', async () => {
    const user = userEvent.setup()
    const state = quickState({
      useExistingDevice: true,
      selectedDeviceId: 'device-1',
      useExistingMetric: true,
      selectedMetricId: 'metric-1',
    })
    render(QuickOnboardingModal, {
      props: {
        state,
        devices: [device()],
        unassignedMetricsByDevice: { 'device-1': [metric()] },
      },
    })

    expect(screen.getByLabelText(/select device/i)).toHaveValue('device-1')
    expect(screen.getByLabelText(/select metric/i)).toHaveValue('metric-1')

    await user.click(screen.getByLabelText(/add new metric/i))
    expect(state.useExistingMetric).toBe(false)
    expect(screen.getByLabelText(/metric key/i)).toBeInTheDocument()
  })

  it('shows QR setup fields and toggles advanced settings', async () => {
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
    const { emitted, rerender } = render(OnboardingQrModal, {
      props: {
        state,
        qrCode: 'data:image/png;base64,abc',
        showAdvanced: false,
        metricsByDeviceId: { 'device-1': [metric()] },
      },
    })

    expect(screen.queryByAltText('ESP32 onboarding QR')).not.toBeInTheDocument()
    expect(screen.getAllByText(/enter the wi-fi network name/i).length).toBeGreaterThan(0)
    expect(screen.getByDisplayValue('token')).toBeInTheDocument()
    expect(screen.getByDisplayValue('greenhouse-esp32')).toBeInTheDocument()
    expect(screen.getByDisplayValue('soil-1')).toBeInTheDocument()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    await user.click(screen.getByRole('button', { name: /copy device token/i }))
    expect(writeText).toHaveBeenCalledWith('token')

    await user.type(screen.getByPlaceholderText(/mywifinetwork/i), 'Garden')
    expect(screen.getByAltText('ESP32 onboarding QR')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /show advanced/i }))

    expect(state.wifiSsid).toBe('Garden')
    expect(emitted()['update:showAdvanced'][0]).toEqual([true])

    await rerender({
      state,
      qrCode: 'data:image/png;base64,abc',
      showAdvanced: true,
      metricsByDeviceId: { 'device-1': [metric()] },
    })
    expect(screen.getByDisplayValue('localhost')).toBeInTheDocument()
    expect(screen.getByLabelText(/mqtt username/i)).toHaveValue('')

    await user.selectOptions(screen.getByRole('combobox'), 'soil-1')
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
