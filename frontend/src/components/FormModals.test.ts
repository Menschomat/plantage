import { render, screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { location, plant, device } from '../test/fixtures'
import DeviceFormModal from './DeviceFormModal.vue'
import LocationFormModal from './LocationFormModal.vue'
import MetricFormModal from './MetricFormModal.vue'
import PlantFormModal from './PlantFormModal.vue'

describe('form modals', () => {
  it('binds and submits the location form', async () => {
    const user = userEvent.setup()
    const form = { id: null, name: '', description: '' }
    const { emitted } = render(LocationFormModal, { props: { form, saving: false } })

    await user.type(screen.getByPlaceholderText(/living room/i), 'Patio')
    await user.type(screen.getByPlaceholderText(/optional notes/i), 'Sunny')
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    expect(form).toMatchObject({ name: 'Patio', description: 'Sunny' })
    expect(emitted().save).toHaveLength(1)
  })

  it('disables plant save until locations exist', () => {
    render(PlantFormModal, {
      props: {
        form: { id: null, name: '', species: '', notes: '', locationId: null },
        locations: [],
        saving: false,
      },
    })

    expect(screen.getByText(/please create a location/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^save$/i })).toBeDisabled()
  })

  it('submits a plant when a location exists', async () => {
    const user = userEvent.setup()
    const form = { id: null, name: '', species: '', notes: '', locationId: 'location-1' }
    const { emitted } = render(PlantFormModal, {
      props: { form, locations: [location()], saving: false },
    })

    await user.type(screen.getByPlaceholderText(/monstera/i), 'Monstera')
    await user.type(screen.getByPlaceholderText(/philodendron/i), 'Monstera deliciosa')
    await user.type(screen.getByPlaceholderText(/watering schedules/i), 'Water weekly')
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    expect(form.name).toBe('Monstera')
    expect(emitted().save).toHaveLength(1)
  })

  it('emits nameInput for device key generation and close from cancel', async () => {
    const user = userEvent.setup()
    const form = { id: null, deviceKey: '', name: '', mqttUsername: '' }
    const { emitted } = render(DeviceFormModal, { props: { form, saving: false } })

    await user.type(screen.getByPlaceholderText(/living room esp32/i), 'Kitchen ESP32')
    await user.click(screen.getByRole('button', { name: /cancel/i }))

    expect(emitted().nameInput.length).toBeGreaterThan(0)
    expect(emitted().close).toHaveLength(1)
  })

  it('submits the device form', async () => {
    const user = userEvent.setup()
    const form = { id: 'device-1', deviceKey: 'greenhouse-esp32', name: 'Greenhouse ESP32', mqttUsername: 'plantage' }
    const { emitted } = render(DeviceFormModal, { props: { form, saving: false } })

    await user.clear(screen.getByPlaceholderText(/living room esp32/i))
    await user.type(screen.getByPlaceholderText(/living room esp32/i), 'Updated ESP32')
    expect(screen.getByPlaceholderText(/broker auth is disabled/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    expect(form.name).toBe('Updated ESP32')
    expect(emitted().save).toHaveLength(1)
  })

  it('renders metric custom type and plant linking controls', async () => {
    const user = userEvent.setup()
    const form = {
      id: null,
      deviceId: 'device-1',
      metricKey: 'soil-1',
      type: 'soil_moisture',
      customType: '',
      name: '',
      unit: 'percent',
      plantId: null,
    }
    const { emitted } = render(MetricFormModal, {
      props: {
        form,
        devices: [device()],
        plants: [plant()],
        saving: false,
      },
    })

    const selects = screen.getAllByRole('combobox')
    await user.selectOptions(selects[0], 'custom')
    await user.type(screen.getByPlaceholderText(/ph_level/i), 'ph_level')
    await user.selectOptions(selects[1], 'plant-1')
    await user.type(screen.getByPlaceholderText(/moisture pin/i), 'pH Level')

    expect(screen.getByDisplayValue('Greenhouse ESP32')).toBeInTheDocument()
    expect(form).toMatchObject({ type: 'custom', customType: 'ph_level', plantId: 'plant-1' })
    expect(emitted().nameInput.length).toBeGreaterThan(0)
  })

  it('submits and cancels the metric form', async () => {
    const user = userEvent.setup()
    const form = {
      id: 'metric-1',
      deviceId: 'device-1',
      metricKey: 'soil-1',
      type: 'soil_moisture',
      customType: '',
      name: 'Soil',
      unit: 'percent',
      plantId: null,
    }
    const { emitted } = render(MetricFormModal, {
      props: { form, devices: [device()], plants: [plant()], saving: false },
    })

    await user.click(screen.getByRole('button', { name: /^save$/i }))
    await user.click(screen.getByRole('button', { name: /cancel/i }))

    expect(emitted().save).toHaveLength(1)
    expect(emitted().close).toHaveLength(1)
  })

  it('shows edit titles for existing records', () => {
    render(PlantFormModal, {
      props: {
        form: { id: 'plant-1', name: 'Monstera', species: '', notes: '', locationId: 'location-1' },
        locations: [location()],
        saving: true,
      },
    })

    expect(screen.getByRole('heading', { name: 'Edit Plant' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled()
  })
})
