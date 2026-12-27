import { api } from '../../lib/api'
import type { Category, Page, Product } from '../../lib/types'

export interface ProductFilters {
  name?: string
  categoryId?: string
  minPrice?: string
  maxPrice?: string
  page?: number
}

export const PAGE_SIZE = 12

export async function searchProducts(filters: ProductFilters): Promise<Page<Product>> {
  const params: Record<string, string | number> = { size: PAGE_SIZE, page: filters.page ?? 0 }
  if (filters.name) params.name = filters.name
  if (filters.categoryId) params.categoryId = filters.categoryId
  if (filters.minPrice) params.minPrice = filters.minPrice
  if (filters.maxPrice) params.maxPrice = filters.maxPrice
  const { data } = await api.get<Page<Product>>('/products', { params })
  return data
}

export async function getProduct(id: string): Promise<Product> {
  const { data } = await api.get<Product>(`/products/${id}`)
  return data
}

export async function getCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>('/categories')
  return data
}
