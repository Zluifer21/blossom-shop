import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { AppLayout } from '../../components/AppLayout'
import { API, server } from '../../test/server'
import { renderAt } from '../../test/render'
import { OrdersPage } from '../orders/OrdersPage'
import { CartPage } from './CartPage'

const routes = [
  { path: '/cart', element: <CartPage /> },
  { path: '/orders', element: <OrdersPage /> },
  { path: '/login', element: <p>Login page</p> },
]

const mug = { id: 1, name: 'Mug', price: 12.5, stock: 3 }
const order = {
  id: 42, status: 'CREATED', total: 12.5, createdAt: '2026-01-01T10:00:00Z',
  items: [{ productId: 1, productName: 'Mug', quantity: 1, unitPrice: 12.5, subtotal: 12.5 }],
}

function fillCart(price = mug.price) {
  localStorage.setItem('shop.cart', JSON.stringify({ lines: [{ productId: 1, name: 'Mug', price, stock: 3, quantity: 1 }] }))
}

function logIn() {
  sessionStorage.setItem('shop.auth', JSON.stringify({
    token: 'jwt', expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    user: { id: 1, email: 'ana@test.dev', fullName: 'Ana', role: 'USER' },
  }))
}

describe('CartPage', () => {
  beforeEach(() => server.use(http.get(`${API}/products/1`, () => HttpResponse.json(mug))))

  it('replaces an old price with the current one', async () => {
    fillCart(9)
    renderAt('/cart', routes)

    await vi.waitFor(() => expect(screen.getByRole('group', { name: 'Order total' })).toHaveTextContent('$12.50'))
  })

  it('sends a visitor to log in instead of ordering', async () => {
    fillCart()
    const user = userEvent.setup()
    renderAt('/cart', routes)

    await user.click(screen.getByRole('button', { name: 'Log in to place order' }))

    expect(await screen.findByText('Login page')).toBeInTheDocument()
  })

  it('places the order, empties the cart and shows it in the history', async () => {
    fillCart()
    logIn()
    server.use(
      http.post(`${API}/orders`, () => HttpResponse.json(order, { status: 201 })),
      http.get(`${API}/orders/me`, () => HttpResponse.json([order])),
    )
    const user = userEvent.setup()
    renderAt('/cart', routes)

    await user.click(screen.getByRole('button', { name: 'Place order' }))

    expect(await screen.findByText('Order #42 was placed.')).toBeInTheDocument()
    expect(await screen.findByText('Order #42')).toBeInTheDocument()
    expect(localStorage.getItem('shop.cart')).toBe('{"lines":[]}')
  })

  it('keeps the cart and shows why when the API rejects the order', async () => {
    fillCart()
    logIn()
    server.use(http.post(`${API}/orders`, () =>
      HttpResponse.json({ status: 409, detail: "Not enough stock for 'Mug'" }, { status: 409 })))
    const user = userEvent.setup()
    renderAt('/cart', routes)

    await user.click(screen.getByRole('button', { name: 'Place order' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("Not enough stock for 'Mug'")
    expect(screen.getByRole('cell', { name: 'Mug' })).toBeInTheDocument()
  })

  it('retries a failed checkout with the same idempotency key', async () => {
    fillCart()
    logIn()
    const keys: (string | null)[] = []
    server.use(
      http.post(`${API}/orders`, ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'))
        return keys.length === 1
          ? HttpResponse.json({ status: 500, detail: 'Try again' }, { status: 500 })
          : HttpResponse.json(order, { status: 201 })
      }),
      http.get(`${API}/orders/me`, () => HttpResponse.json([order])),
    )
    const user = userEvent.setup()
    renderAt('/cart', routes)

    await user.click(screen.getByRole('button', { name: 'Place order' }))
    await screen.findByRole('alert')
    await user.click(screen.getByRole('button', { name: 'Place order' }))

    expect(await screen.findByText('Order #42 was placed.')).toBeInTheDocument()
    expect(keys[0]).toBeTruthy()
    expect(keys[1]).toBe(keys[0])
  })

  it('empties the cart on logout', async () => {
    fillCart()
    logIn()
    const user = userEvent.setup()
    renderAt('/', [{ path: '/', element: <AppLayout /> }])

    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(screen.getByRole('link', { name: 'Cart, 0 items' })).toBeInTheDocument()
  })
})
