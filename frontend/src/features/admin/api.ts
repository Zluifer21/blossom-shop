import { api } from '../../lib/api'
import type { Product } from '../../lib/types'
import type { ProductValues } from './schema'

/** The API wants only the detail that belongs to the product's type. */
function toRequest(values: ProductValues, version?: number) {
  return {
    type: values.type,
    name: values.name,
    description: values.description,
    price: Number(values.price),
    stock: Number(values.stock),
    categoryId: Number(values.categoryId),
    weightKg: values.type === 'PHYSICAL' ? Number(values.weightKg) : null,
    licenseType: values.type === 'DIGITAL' ? values.licenseType : null,
    version,
  }
}

export async function saveProduct(values: ProductValues, existing?: Product): Promise<Product> {
  const { data } = existing
    ? await api.put<Product>(`/products/${existing.id}`, toRequest(values, existing.version))
    : await api.post<Product>('/products', toRequest(values))
  return data
}

export async function deleteProduct(id: number): Promise<void> {
  await api.delete(`/products/${id}`)
}

export async function uploadProductImage(id: number, file: File): Promise<Product> {
  const form = new FormData()
  form.append('file', file)
  // Longer than other requests: the photo has to travel to the API and on to the image service.
  const { data } = await api.put<Product>(`/products/${id}/image`, form, { timeout: 60000 })
  return data
}

export async function deleteProductImage(id: number): Promise<Product> {
  const { data } = await api.delete<Product>(`/products/${id}/image`)
  return data
}
