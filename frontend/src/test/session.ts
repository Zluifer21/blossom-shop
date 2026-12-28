import { http, HttpResponse } from 'msw'
import { API, server } from './server'

/** A returning visitor: the app finds the hint and gets the session back from the refresh cookie. */
export function logInAs(role: 'USER' | 'ADMIN' = 'USER') {
  localStorage.setItem('shop.session', '1')
  server.use(http.post(`${API}/auth/refresh`, () => HttpResponse.json({
    token: 'jwt', tokenType: 'Bearer', expiresAt: new Date(Date.now() + 900_000).toISOString(),
    user: { id: 1, email: 'ana@test.dev', fullName: 'Ana', role },
  })))
}
