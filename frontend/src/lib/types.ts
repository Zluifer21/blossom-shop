export type Role = 'USER' | 'ADMIN'

export interface User {
  id: number
  email: string
  fullName: string
  role: Role
}

export interface AuthResponse {
  token: string
  tokenType: string
  expiresAt: string
  user: User
}

export type ProductType = 'PHYSICAL' | 'DIGITAL'

export interface Category {
  id: number
  name: string
}

export interface Product {
  id: number
  type: ProductType
  name: string
  description: string | null
  price: number
  stock: number
  category: Category
  weightKg: number | null
  licenseType: string | null
  /** Sent back on update, so a save can't silently overwrite newer changes such as sales. */
  version?: number
  /** The uploaded photo, if there is one. */
  imageUrl?: string | null
}

export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface OrderItem {
  productId: number
  productName: string
  quantity: number
  unitPrice: number
  subtotal: number
  imageUrl?: string | null
}

export interface Order {
  id: number
  status: string
  total: number
  createdAt: string
  items: OrderItem[]
}
