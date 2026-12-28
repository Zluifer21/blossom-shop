import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { ServerWakingNotice } from '../components/ServerWakingNotice'
import { API, server } from '../test/server'
import { api } from './api'
import { wakeSettings } from './serverWake'

describe('sleeping server', () => {
  const original = { ...wakeSettings }
  beforeEach(() => Object.assign(wakeSettings, { intervalMs: 20, deadlineMs: 1000 }))
  afterEach(() => Object.assign(wakeSettings, original))

  /** The probe fails until `awake` is called. */
  function sleepingServer() {
    let up = false
    server.use(http.get(`${API}/categories`, () => (up ? HttpResponse.json([]) : HttpResponse.error())))
    return { awake: () => { up = true }, isUp: () => up }
  }

  it('shows a notice, waits and repeats a safe request', async () => {
    const backend = sleepingServer()
    server.use(http.post(`${API}/auth/login`, () =>
      backend.isUp() ? HttpResponse.json({ token: 't' }) : new HttpResponse(null, { status: 503 })))
    render(<ServerWakingNotice />)

    const request = api.post('/auth/login', {})
    expect(await screen.findByText(/server is waking up/i)).toBeInTheDocument()
    backend.awake()

    await expect(request).resolves.toMatchObject({ data: { token: 't' } })
    expect(screen.queryByText(/server is waking up/i)).not.toBeInTheDocument()
  })

  it('repeats an order with the same idempotency key', async () => {
    const backend = sleepingServer()
    const keys: (string | null)[] = []
    server.use(http.post(`${API}/orders`, ({ request }) => {
      keys.push(request.headers.get('Idempotency-Key'))
      if (keys.length > 1) return HttpResponse.json({ id: 1 }, { status: 201 })
      backend.awake()
      return HttpResponse.error()
    }))

    await api.post('/orders', {}, { headers: { 'Idempotency-Key': 'abc' } })

    expect(keys).toEqual(['abc', 'abc'])
  })

  it('does not repeat a request that could create something twice', async () => {
    const backend = sleepingServer()
    let attempts = 0
    server.use(http.post(`${API}/auth/register`, () => {
      attempts += 1
      backend.awake()
      return HttpResponse.error()
    }))

    await expect(api.post('/auth/register', {})).rejects.toThrow('ready now')
    expect(attempts).toBe(1)
  })
})
