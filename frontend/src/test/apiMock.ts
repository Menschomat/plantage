import { vi } from 'vitest'
import { assignment, device, location, metric, plant, reading } from './fixtures'

export function mockFetchJson(body: unknown, init: ResponseInit = {}) {
  const response = new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export function mockFetchNoContent() {
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export function mockFetchError(body: unknown, init: ResponseInit = { status: 400, statusText: 'Bad Request' }) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      headers: { 'Content-Type': 'application/json' },
      ...init,
    }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export function mockInitialApiFetches() {
  const fetchMock = vi.fn((input: RequestInfo | URL) => {
    const url = String(input)
    if (url === '/api/v1/locations') return Promise.resolve(json([location()]))
    if (url === '/api/v1/plants') return Promise.resolve(json([plant()]))
    if (url === '/api/v1/sensor-devices') return Promise.resolve(json([device()]))
    if (url === '/api/v1/metrics') return Promise.resolve(json([metric()]))
    if (url === '/api/v1/plants/plant-1/metrics') return Promise.resolve(json([assignment()]))
    if (url === '/api/v1/metrics/metric-1/readings/latest') return Promise.resolve(json(reading()))
    return Promise.resolve(json({ message: `Unexpected ${url}` }, { status: 500 }))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function json(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
}
