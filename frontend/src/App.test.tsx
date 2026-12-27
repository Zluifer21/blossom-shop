import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from './routes'
import { AuthProvider } from './providers/AuthProvider'
import { CartProvider } from './providers/CartProvider'

describe('App routes', () => {
  it.each([
    ['/login', 'Log in'],
    ['/register', 'Create an account'],
    ['/cart', 'Your cart is empty'],
    ['/orders', 'Log in'],
  ])('loads the page for %s', async (path, heading) => {
    render(
      <AuthProvider>
        <CartProvider>
          <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
        </CartProvider>
      </AuthProvider>,
    )

    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument()
  })
})
