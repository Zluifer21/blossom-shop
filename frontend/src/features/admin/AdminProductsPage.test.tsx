import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { ProtectedRoute } from '../../components/ProtectedRoute'
import { API, server } from '../../test/server'
import { renderAt } from '../../test/render'
import { AdminProductsPage } from './AdminProductsPage'
import { uploadProductImage } from './api'
import { ApiError } from '../../lib/api'

// jsdom's files can't be sent with Node's fetch, so only the upload itself is replaced.
vi.mock('./api', async (original) => ({ ...(await original<typeof import('./api')>()), uploadProductImage: vi.fn() }))

const routes = [{ path: '/admin/products', element: <ProtectedRoute role="ADMIN"><AdminProductsPage /></ProtectedRoute> }]
const book = {
  id: 7, type: 'PHYSICAL', name: 'Clean Code', description: 'A handbook', price: 34, stock: 30,
  category: { id: 1, name: 'Books' }, weightKg: 0.65, licenseType: null, version: 4,
}

function logInAs(role: 'USER' | 'ADMIN') {
  sessionStorage.setItem('shop.auth', JSON.stringify({
    token: 'jwt', expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    user: { id: 1, email: 'ana@test.dev', fullName: 'Ana', role },
  }))
}

describe('AdminProductsPage', () => {
  beforeEach(() => server.use(
    http.get(`${API}/categories`, () => HttpResponse.json([{ id: 1, name: 'Books' }])),
    http.get(`${API}/products`, () => HttpResponse.json({ content: [book], page: 0, size: 12, totalElements: 1, totalPages: 1 })),
  ))

  it('is not shown to a regular user', async () => {
    logInAs('USER')
    renderAt('/admin/products', routes)

    expect(await screen.findByText("You don't have access to this page")).toBeInTheDocument()
  })

  it('saves a new stock together with the version that was read', async () => {
    logInAs('ADMIN')
    let sent: unknown
    server.use(http.put(`${API}/products/7`, async ({ request }) => {
      sent = await request.json()
      return HttpResponse.json({ ...book, stock: 50 })
    }))
    const user = userEvent.setup()
    renderAt('/admin/products', routes)

    await user.click(await screen.findByRole('button', { name: 'Edit Clean Code' }))
    const stock = screen.getByLabelText('Stock')
    await user.clear(stock)
    await user.type(stock, '50')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Clean Code was saved.')).toBeInTheDocument()
    expect(sent).toMatchObject({ stock: 50, version: 4, weightKg: 0.65, licenseType: null })
  })

  it('explains why a product cannot be deleted', async () => {
    logInAs('ADMIN')
    server.use(http.delete(`${API}/products/7`, () =>
      HttpResponse.json({ status: 409, detail: 'The product is part of an order.' }, { status: 409 })))
    const user = userEvent.setup()
    renderAt('/admin/products', routes)

    await user.click(await screen.findByRole('button', { name: 'Delete Clean Code' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(await screen.findByText('The product is part of an order.')).toBeInTheDocument()
  })

  it('uploads the chosen photo after saving, and keeps the form open if that fails', async () => {
    logInAs('ADMIN')
    server.use(http.put(`${API}/products/7`, () => HttpResponse.json({ ...book, version: 5 })))
    vi.mocked(uploadProductImage)
      .mockRejectedValueOnce(new ApiError('The image service failed.', 500))
      .mockResolvedValue({ ...book, type: 'PHYSICAL', imageUrl: 'https://images.test/7.png' })
    URL.createObjectURL = () => 'blob:preview'
    URL.revokeObjectURL = () => {}
    const user = userEvent.setup()
    renderAt('/admin/products', routes)

    await user.click(await screen.findByRole('button', { name: 'Edit Clean Code' }))
    await user.upload(screen.getByLabelText('Photo'), new File(['x'], 'cover.png', { type: 'image/png' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText(/saved, but not its photo. The image service failed./)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Clean Code was saved.')).toBeInTheDocument()
    expect(uploadProductImage).toHaveBeenCalledTimes(2)
    expect(vi.mocked(uploadProductImage).mock.calls[1][1].name).toBe('cover.png')
  })
})
