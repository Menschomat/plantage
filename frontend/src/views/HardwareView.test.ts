import { render, screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { device, metric, reading } from '../test/fixtures'
import HardwareView from './HardwareView.vue'

describe('HardwareView', () => {
  it('renders device metrics, linked plant labels, readings, and emits actions', async () => {
    const user = userEvent.setup()
    const currentDevice = device()
    const currentMetric = metric()
    const { emitted } = render(HardwareView, {
      props: {
        devices: [currentDevice],
        metricsByDeviceId: { 'device-1': [currentMetric] },
        metricAssignments: {
          'metric-1': { plantId: 'plant-1', assignmentId: 'assignment-1', plantName: 'Monstera' },
        },
        latestReadings: { 'metric-1': reading({ numericValue: 36.7 }) },
      },
    })

    expect(screen.getByText('Greenhouse ESP32')).toBeInTheDocument()
    expect(screen.getByText('Linked: Monstera')).toBeInTheDocument()
    expect(screen.getByText('36.7 percent')).toBeInTheDocument()

    await user.click(screen.getByTitle('Rotate setup token / Show QR'))
    expect(screen.getByText(/invalidates the previous token/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /cancel/i }))
    expect(emitted().requestSetupToken).toBeUndefined()

    await user.click(screen.getByTitle('Rotate setup token / Show QR'))
    await user.click(screen.getByRole('button', { name: /generate token/i }))
    await user.click(screen.getByTitle('Edit Device'))
    await user.click(screen.getByTitle('Delete Device'))
    await user.click(screen.getByRole('button', { name: /add metric/i }))
    await user.click(screen.getByTitle('Edit Metric'))
    await user.click(screen.getByTitle('Delete Metric'))

    expect(emitted().requestSetupToken[0][0]).toMatchObject({ id: 'device-1' })
    expect(emitted().editDevice[0][0]).toMatchObject({ id: 'device-1' })
    expect(emitted().deleteDevice[0][0]).toMatchObject({ id: 'device-1' })
    expect(emitted().addMetric[0]).toEqual(['device-1'])
    expect(emitted().editMetric[0][0]).toMatchObject({ id: 'metric-1' })
    expect(emitted().deleteMetric[0][0]).toMatchObject({ id: 'metric-1' })
  })

  it('renders empty hardware state and add-device action', async () => {
    const user = userEvent.setup()
    const { emitted } = render(HardwareView, {
      props: {
        devices: [],
        metricsByDeviceId: {},
        metricAssignments: {},
        latestReadings: {},
      },
    })

    expect(screen.getByText('No hardware devices')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /register esp32 device/i }))
    expect(emitted().addDevice).toHaveLength(1)
  })

  it('explains devices waiting for first readings', () => {
    render(HardwareView, {
      props: {
        devices: [device({ lastSeenAt: null })],
        metricsByDeviceId: {},
        metricAssignments: {},
        latestReadings: {},
      },
    })

    expect(screen.getByText('Waiting for first reading')).toBeInTheDocument()
  })
})
