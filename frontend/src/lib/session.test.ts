import { http, HttpResponse } from 'msw'
import { API, server } from '../test/server'
import { api, setAuthToken, setUnauthorizedHandler } from './api'

const session = { token: 'new', tokenType: 'Bearer', expiresAt: '2030-01-01T00:00:00Z', user: { id: 1 } }
const expired = () => HttpResponse.json({ status: 401 }, { status: 401 })

describe('expired access token', () => {
  afterEach(() => {
    setAuthToken(null)
    setUnauthorizedHandler(null)
  })

  it('refreshes once for requests that fail together, then repeats them', async () => {
    let refreshes = 0
    server.use(
      http.post(`${API}/auth/refresh`, () => {
        refreshes += 1
        return HttpResponse.json(session)
      }),
      http.get(`${API}/orders/me`, ({ request }) =>
        request.headers.get('Authorization') === 'Bearer new' ? HttpResponse.json([]) : expired()),
    )
    setAuthToken('old')

    const answers = await Promise.all([api.get('/orders/me'), api.get('/orders/me')])

    expect(answers.map((answer) => answer.status)).toEqual([200, 200])
    expect(refreshes).toBe(1)
  })

  it('logs out when the session can no longer be renewed', async () => {
    const loggedOut = vi.fn()
    server.use(http.post(`${API}/auth/refresh`, expired), http.get(`${API}/orders/me`, expired))
    setAuthToken('old')
    setUnauthorizedHandler(loggedOut)

    await expect(api.get('/orders/me')).rejects.toMatchObject({ status: 401 })
    expect(loggedOut).toHaveBeenCalledOnce()
  })
})
