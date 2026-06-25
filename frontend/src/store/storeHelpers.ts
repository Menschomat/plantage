import { error, notice, saving } from './plantageState'

export function clearMessages() {
  error.value = null
  notice.value = null
}

export function normalize(value: string) {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function requestErrorMessage(requestError: unknown, fallback: string) {
  return requestError instanceof Error ? requestError.message : fallback
}

export async function closeModalAfterSave(save: () => Promise<void>, close: () => void) {
  await save()
  if (!error.value) {
    close()
  }
}

export async function withSaving(action: () => Promise<void>) {
  saving.value = true
  try {
    await action()
  } finally {
    saving.value = false
  }
}
