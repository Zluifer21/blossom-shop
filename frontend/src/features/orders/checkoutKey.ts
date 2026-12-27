import type { NewOrderItem } from './api'

const STORAGE_KEY = 'shop.checkout'
const MAX_AGE_MS = 24 * 60 * 60 * 1000

/**
 * One key per checkout attempt. Retrying the same cart reuses it, even after a reload, so the API
 * answers with the order it already created instead of making another.
 */
export function checkoutKey(items: NewOrderItem[]): string {
  const cart = JSON.stringify(items)
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (saved?.cart === cart && Date.now() - saved.createdAt < MAX_AGE_MS) return saved.key
  } catch {
    // An unreadable entry is simply replaced.
  }
  // randomUUID only exists on https and localhost.
  const key = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ cart, key, createdAt: Date.now() }))
  return key
}

export const clearCheckoutKey = () => localStorage.removeItem(STORAGE_KEY)
