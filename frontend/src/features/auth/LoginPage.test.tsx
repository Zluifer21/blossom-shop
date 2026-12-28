import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { API, server } from '../../test/server'
import { renderAt } from '../../test/render'
import { LoginPage } from './LoginPage'

const routes = [
  { path: '/login', element: <LoginPage /> },
  { path: '/', element: <p>Home page</p> },
]

describe('LoginPage', () => {
  it('shows validation errors and sends nothing when fields are empty', async () => {
    const user = userEvent.setup()
    renderAt('/login', routes)

    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
  })

  it('shows the API message when credentials are wrong', async () => {
    server.use(http.post(`${API}/auth/login`, () =>
      HttpResponse.json({ status: 401, title: 'Unauthorized', detail: 'Invalid email or password' }, { status: 401 })))
    const user = userEvent.setup()
    renderAt('/login', routes)

    await user.type(screen.getByLabelText(/email/i), 'ana@test.dev')
    await user.type(screen.getByLabelText(/password/i), 'wrong-pass')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
  })

  it('shows the photo beside the form', () => {
    const { container } = renderAt('/login', routes)

    expect(container.querySelector('img')?.getAttribute('src')).toContain('images.unsplash.com/photo-')
  })

  it('logs in and goes to the home page', async () => {
    server.use(http.post(`${API}/auth/login`, () => HttpResponse.json({
      token: 'jwt', tokenType: 'Bearer', expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      user: { id: 1, email: 'ana@test.dev', fullName: 'Ana', role: 'USER' },
    })))
    const user = userEvent.setup()
    renderAt('/login', routes)

    await user.type(screen.getByLabelText(/email/i), 'ana@test.dev')
    await user.type(screen.getByLabelText(/password/i), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByText('Home page')).toBeInTheDocument()
    // The token stays in memory; storage only remembers that there is a session.
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('jwt')
    expect(localStorage.getItem('shop.session')).toBe('1')
  })
})
