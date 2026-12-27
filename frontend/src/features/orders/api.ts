import { api } from '../../lib/api'
import type { Order } from '../../lib/types'

export interface NewOrderItem {
  productId: number
  quantity: number
}

export async function createOrder(items: NewOrderItem[], idempotencyKey: string): Promise<Order> {
  const { data } = await api.post<Order>('/orders', { items }, { headers: { 'Idempotency-Key': idempotencyKey } })
  return data
}

export async function getMyOrders(): Promise<Order[]> {
  const { data } = await api.get<Order[]>('/orders/me')
  return data
}
