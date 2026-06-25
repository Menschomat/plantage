import { api, type Location, type LocationPayload } from '../api'
import { locationForm, locations, notice, plantForm, plants, saving } from './plantageState'
import { clearMessages, closeModalAfterSave, normalize, requestErrorMessage } from './storeHelpers'
import { error, isLocationModalOpen } from './plantageState'

export function resetLocationForm() {
  locationForm.id = null
  locationForm.name = ''
  locationForm.description = ''
}

export function editLocation(location: Location) {
  clearMessages()
  locationForm.id = location.id
  locationForm.name = location.name
  locationForm.description = location.description ?? ''
}

export async function saveLocation() {
  clearMessages()
  saving.value = true
  const payload: LocationPayload = {
    name: locationForm.name,
    description: normalize(locationForm.description),
  }

  try {
    if (locationForm.id === null) {
      const created = await api.createLocation(payload)
      locations.value = [...locations.value, created]
      plantForm.locationId = plantForm.locationId ?? created.id
      notice.value = 'Location created.'
    } else {
      const updated = await api.updateLocation(locationForm.id, payload)
      locations.value = locations.value.map((location) =>
        location.id === updated.id ? updated : location,
      )
      plants.value = plants.value.map((plant) =>
        plant.locationId === updated.id ? { ...plant, locationName: updated.name } : plant,
      )
      notice.value = 'Location updated.'
    }
    resetLocationForm()
  } catch (requestError) {
    error.value = requestErrorMessage(requestError, 'Unable to save location.')
  } finally {
    saving.value = false
  }
}

export async function handleSaveLocation() {
  await closeModalAfterSave(saveLocation, () => {
    isLocationModalOpen.value = false
  })
}

export function createLocationDeletion(loadData: () => Promise<void>) {
  return async function removeLocation(location: Location) {
    clearMessages()
    try {
      await api.deleteLocation(location.id)
      await loadData()
      notice.value = 'Location deleted.'
    } catch (requestError) {
      error.value = requestErrorMessage(requestError, 'Unable to delete location.')
    }
  }
}
