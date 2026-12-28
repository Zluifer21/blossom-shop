import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { API, server } from '../../test/server'
import { renderAt } from '../../test/render'
import { ProductsPage } from './ProductsPage'

const routes = [{ path: '/', element: <ProductsPage /> }]
const categories = http.get(`${API}/categories`, () => HttpResponse.json([{ id: 1, name: 'Books' }]))

const page = (content: unknown[]) => ({ content, page: 0, size: 12, totalElements: content.length, totalPages: 1 })
const book = {
  id: 7, type: 'PHYSICAL', name: 'Clean Code', description: 'A handbook', price: 34, stock: 30,
  category: { id: 1, name: 'Books' }, weightKg: 0.65, licenseType: null,
}

describe('ProductsPage', () => {
  it('shows a loader, then the products', async () => {
    server.use(categories, http.get(`${API}/products`, () => HttpResponse.json(page([book]))))
    renderAt('/', routes)

    expect(screen.getByLabelText('Loading products')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Clean Code' })).toBeInTheDocument()
    expect(screen.getByText('$34.00')).toBeInTheDocument()
  })

  it('shows an empty state when nothing matches', async () => {
    server.use(categories, http.get(`${API}/products`, () => HttpResponse.json(page([]))))
    renderAt('/?name=zzz', routes)

    expect(await screen.findByText('No products match these filters')).toBeInTheDocument()
  })

  it('shows an error with a retry button that loads again', async () => {
    let calls = 0
    server.use(categories, http.get(`${API}/products`, () => {
      calls += 1
      return calls === 1
        ? HttpResponse.json({ status: 500, detail: 'Something went wrong on our side.' }, { status: 500 })
        : HttpResponse.json(page([book]))
    }))
    const user = userEvent.setup()
    renderAt('/', routes)

    expect(await screen.findByText('Something went wrong on our side.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('heading', { name: 'Clean Code' })).toBeInTheDocument()
  })

  it('sends the name filter to the API', async () => {
    const seen: string[] = []
    server.use(categories, http.get(`${API}/products`, ({ request }) => {
      seen.push(new URL(request.url).searchParams.get('name') ?? '')
      return HttpResponse.json(page([book]))
    }))
    const user = userEvent.setup()
    renderAt('/', routes)
    await screen.findByRole('heading', { name: 'Clean Code' })

    await user.type(screen.getByLabelText('Search by name'), 'clean')

    await vi.waitFor(() => expect(seen).toContain('clean'))
  })

  it('changes the cart with the same buttons once the product is in it', async () => {
    server.use(categories, http.get(`${API}/products`, () => HttpResponse.json(page([book]))))
    const user = userEvent.setup()
    renderAt('/', routes)

    await user.click(await screen.findByRole('button', { name: 'Add Clean Code to cart' }))
    await user.click(screen.getByRole('button', { name: 'More Clean Code' }))
    await user.click(screen.getByRole('button', { name: 'More Clean Code' }))

    expect(screen.getByRole('spinbutton', { name: 'Quantity of Clean Code' })).toHaveValue(3)
    expect(JSON.parse(localStorage.getItem('shop.cart')!).lines[0].quantity).toBe(3)

    for (let i = 0; i < 3; i++) await user.click(screen.getByRole('button', { name: 'Less Clean Code' }))

    expect(screen.getByRole('button', { name: 'Add Clean Code to cart' })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('shop.cart')!).lines).toEqual([])
  })
})
