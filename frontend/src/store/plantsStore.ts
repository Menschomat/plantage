import { api, type Plant, type PlantPayload } from '../api'
import {
  error,
  isPlantModalOpen,
  locations,
  notice,
  plantForm,
  plants,
  saving,
  selectedLocationId,
} from './plantageState'
import { clearMessages, closeModalAfterSave, normalize, requestErrorMessage } from './storeHelpers'

export function resetPlantForm() {
  plantForm.id = null
  plantForm.name = ''
  plantForm.species = ''
  plantForm.notes = ''
  plantForm.locationId =
    typeof selectedLocationId.value === 'string' && selectedLocationId.value !== 'all'
      ? selectedLocationId.value
      : (locations.value[0]?.id ?? null)
}

export function editPlant(plant: Plant) {
  clearMessages()
  plantForm.id = plant.id
  plantForm.name = plant.name
  plantForm.species = plant.species ?? ''
  plantForm.notes = plant.notes ?? ''
  plantForm.locationId = plant.locationId
}

export function createPlantActions(loadData: () => Promise<void>) {
  async function savePlant() {
    clearMessages()
    saving.value = true
    const payload: PlantPayload = {
      name: plantForm.name,
      species: normalize(plantForm.species),
      notes: normalize(plantForm.notes),
      locationId: plantForm.locationId,
    }

    try {
      if (plantForm.id === null) {
        const created = await api.createPlant(payload)
        plants.value = [...plants.value, created]
        notice.value = 'Plant created.'
      } else {
        const updated = await api.updatePlant(plantForm.id, payload)
        plants.value = plants.value.map((plant) => (plant.id === updated.id ? updated : plant))
        notice.value = 'Plant updated.'
      }
      resetPlantForm()
      await loadData()
    } catch (requestError) {
      error.value = requestErrorMessage(requestError, 'Unable to save plant.')
    } finally {
      saving.value = false
    }
  }

  async function handleSavePlant() {
    await closeModalAfterSave(savePlant, () => {
      isPlantModalOpen.value = false
    })
  }

  async function removePlant(plant: Plant) {
    clearMessages()
    try {
      await api.deletePlant(plant.id)
      await loadData()
      notice.value = 'Plant deleted.'
    } catch (requestError) {
      error.value = requestErrorMessage(requestError, 'Unable to delete plant.')
    }
  }

  return {
    handleSavePlant,
    removePlant,
    savePlant,
  }
}
