import { onBeforeUnmount, ref } from 'vue'
import type { MetricReading } from '../api'
import { devices, latestReadings, metrics } from '../store/plantageState'

const SSE_URL = '/api/v1/events/readings'
const RECONNECT_DELAY_MS = 3000

interface SseMessage {
  type: 'reading' | 'heartbeat'
  reading?: MetricReading
}

/**
 * Opens a persistent Server-Sent Events connection to the backend and patches
 * {@link latestReadings} in-place whenever a new reading arrives.
 *
 * The backend emits two event types:
 *  - `reading`   — a new MetricReading was ingested (patches latestReadings)
 *  - `heartbeat` — a keep-alive tick every 15 s that flushes proxy buffers and
 *                  confirms the connection is live (sets connected = true)
 *
 * Multi-tenant note: pass a tenantId as a query param to SSE_URL when needed;
 * the backend can then filter its Multi stream per tenant.
 */
export function useReadingsStream() {
  const connected = ref(false)
  let source: EventSource | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let destroyed = false

  function connect() {
    if (destroyed) return

    source = new EventSource(SSE_URL)

    source.addEventListener('message', (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data) as SseMessage
        // Any event (heartbeat or reading) confirms the connection is live.
        connected.value = true

        if (msg.type === 'reading' && msg.reading) {
          latestReadings.value = {
            ...latestReadings.value,
            [msg.reading.metricId]: msg.reading,
          }

          const readingMetric = metrics.value.find((m) => m.id === msg.reading!.metricId)
          if (readingMetric) {
            const timestamp = msg.reading.receivedAt || msg.reading.measuredAt
            devices.value = devices.value.map((device) =>
              device.id === readingMetric.deviceId ? { ...device, lastSeenAt: timestamp } : device
            )
          }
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
