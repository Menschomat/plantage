import { onBeforeUnmount, ref } from 'vue'
import type { MetricReading } from '../api'
import { latestReadings } from '../store/plantageState'

const SSE_URL = '/api/v1/events/readings'
const RECONNECT_DELAY_MS = 3000

/**
 * Opens a persistent Server-Sent Events connection to the backend and patches
 * {@link latestReadings} in-place whenever a new reading arrives.
 *
 * The native EventSource API handles reconnection transparently after network
 * blips. We additionally implement a manual reconnect loop for cases where the
 * backend is temporarily unavailable (e.g. during dev restarts).
 *
 * Multi-tenant note: when tenant scoping is needed, pass a tenantId and append
 * it as a query param to SSE_URL. The backend can then filter its Multi stream.
 */
export function useReadingsStream() {
  const connected = ref(false)
  let source: EventSource | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let destroyed = false

  function connect() {
    if (destroyed) return

    source = new EventSource(SSE_URL)

    source.addEventListener('open', () => {
      connected.value = true
    })

    source.addEventListener('message', (event: MessageEvent) => {
      try {
        const reading = JSON.parse(event.data) as MetricReading
        latestReadings.value = {
          ...latestReadings.value,
          [reading.metricId]: reading,
        }
      } catch {
        // malformed event — ignore
      }
    })

    source.addEventListener('error', () => {
      connected.value = false
      source?.close()
      source = null
      // Schedule a manual reconnect attempt after a short delay.
      // This covers the case where EventSource's own retry gives up.
      if (!destroyed) {
        reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS)
      }
    })
  }

  function close() {
    destroyed = true
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
    source?.close()
    source = null
    connected.value = false
  }

  connect()
  onBeforeUnmount(close)

  return { connected, close }
}
