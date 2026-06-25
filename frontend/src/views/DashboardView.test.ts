import { render, screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { assignment, location, plant, reading } from '../test/fixtures'
import DashboardView from './DashboardView.vue'

describe('DashboardView', () => {
  it('renders locations, plant cards, metric readings, and emits dashboard actions', async () => {
    const user = userEvent.setup()
    const locations = [location(), location({ id: 'location-2', name: 'Kitchen' })]
    const plants = [plant()]
    const { emitted } = render(DashboardView, {
      props: {
        locations,
        plants,
        filteredPlants: plants,
        selectedLocationId: 'all',
        plantCountByLocation: { 'location-1': 1, 'location-2': 0 },
        assignmentsByPlant: { 'plant-1': [assignment()] },
        latestReadings: { 'metric-1': reading({ numericValue: 55.2 }) },
      },
    })

    expect(screen.getByText('All locations')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'All Plants' })).toBeInTheDocument()
    expect(screen.getByText('Monstera')).toBeInTheDocument()
    expect(screen.getByText('55.2 percent')).toBeInTheDocument()

    await user.click(screen.getByText('Kitchen'))
    await user.click(screen.getByRole('button', { name: /add plant/i }))
    await user.click(screen.getByTitle('Edit plant'))
    await user.click(screen.getByTitle('Delete plant'))
    await user.click(screen.getByTitle('Remove Assignment'))

    expect(emitted()['update:selectedLocationId']).toEqual([['location-2']])
    expect(emitted().addPlant).toHaveLength(1)
    expect(emitted().editPlant[0][0]).toMatchObject({ id: 'plant-1' })
    expect(emitted().deletePlant[0][0]).toMatchObject({ id: 'plant-1' })
    expect(emitted().removeAssignment[0]).toEqual(['plant-1', 'assignment-1'])
  })

  it('renders empty state and emits quick onboarding for plants without metrics', async () => {
    const user = userEvent.setup()
    const plants = [plant()]
    const { emitted, rerender } = render(DashboardView, {
      props: {
        locations: [location()],
        plants,
        filteredPlants: [],
        selectedLocationId: 'all',
        plantCountByLocation: {},
        assignmentsByPlant: {},
        latestReadings: {},
      },
    })

    expect(screen.getByText('No plants found')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: /^add plant$/i })[1])
    expect(emitted().addPlant).toHaveLength(1)

    await rerender({
      locations: [location()],
      plants,
      filteredPlants: plants,
      selectedLocationId: 'all',
      plantCountByLocation: { 'location-1': 1 },
      assignmentsByPlant: {},
      latestReadings: {},
    })

    await user.click(screen.getByRole('button', { name: /connect sensor/i }))
    expect(emitted().quickOnboard[0][0]).toMatchObject({ id: 'plant-1' })
  })
})
