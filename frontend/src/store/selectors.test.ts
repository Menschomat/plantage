import { beforeEach, describe, expect, it } from 'vitest'
import { assignment, location, metric, plant } from '../test/fixtures'
import {
  assignmentsByPlant,
  locations,
  metrics,
  plants,
  selectedLocationId,
} from './plantageState'
import {
  filteredPlants,
  metricAssignments,
  metricsByDeviceId,
  plantCountByLocation,
  unassignedMetricsByDevice,
} from './selectors'

describe('store selectors', () => {
  beforeEach(() => {
    locations.value = [location(), location({ id: 'location-2', name: 'Kitchen' })]
    plants.value = [
      plant(),
      plant({ id: 'plant-2', name: 'Basil', locationId: 'location-2', locationName: 'Kitchen' }),
    ]
    metrics.value = [
      metric(),
      metric({ id: 'metric-2', metricKey: 'temp-1', type: 'temperature' }),
    ]
    assignmentsByPlant.value = {
      'plant-1': [assignment()],
    }
    selectedLocationId.value = 'all'
  })

  it('filters plants by selected location and counts plants per location', () => {
    expect(filteredPlants.value).toHaveLength(2)

    selectedLocationId.value = 'location-2'

    expect(filteredPlants.value.map((currentPlant) => currentPlant.name)).toEqual(['Basil'])
    expect(plantCountByLocation.value).toEqual({ 'location-1': 1, 'location-2': 1 })
  })

  it('groups metrics by device and exposes only unassigned metrics by device', () => {
    expect(metricsByDeviceId.value['device-1']).toHaveLength(2)
    expect(unassignedMetricsByDevice.value['device-1'].map((currentMetric) => currentMetric.id)).toEqual(['metric-2'])
  })

  it('summarizes metric assignments with plant names', () => {
    expect(metricAssignments.value['metric-1']).toEqual({
      plantId: 'plant-1',
      assignmentId: 'assignment-1',
      plantName: 'Monstera',
    })
  })
})
