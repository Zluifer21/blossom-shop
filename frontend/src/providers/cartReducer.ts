import type { Product } from '../lib/types'

export interface CartLine {
  productId: number
  name: string
  price: number
  stock: number
  quantity: number
  imageUrl?: string | null
}

export interface CartState {
  lines: CartLine[]
}

export type CartAction =
  | { type: 'add'; product: Pick<Product, 'id' | 'name' | 'price' | 'stock' | 'imageUrl'>; quantity: number }
  | { type: 'setQuantity'; productId: number; quantity: number }
  | { type: 'refresh'; product: Pick<Product, 'id' | 'name' | 'price' | 'stock' | 'imageUrl'> }
  | { type: 'remove'; productId: number }
  | { type: 'clear' }

/** Same limit the API applies to one product in an order. */
export const MAX_PER_PRODUCT = 100

/** Whole units only, at least 1 and never above the stock or the per-product limit. */
const clamp = (value: number, stock: number) => Math.max(1, Math.min(Math.trunc(value) || 1, stock, MAX_PER_PRODUCT))

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const { product, quantity } = action
      const existing = state.lines.find((line) => line.productId === product.id)
      if (existing) {
        return {
          lines: state.lines.map((line) =>
            line.productId === product.id
              ? { ...line, price: product.price, stock: product.stock, imageUrl: product.imageUrl, quantity: clamp(line.quantity + quantity, product.stock) }
              : line,
          ),
        }
      }
      return {
        lines: [
          ...state.lines,
          { productId: product.id, name: product.name, price: product.price, stock: product.stock, imageUrl: product.imageUrl,
            quantity: clamp(quantity, product.stock) },
        ],
      }
    }
    case 'setQuantity':
      return {
        lines: state.lines.map((line) =>
          line.productId === action.productId ? { ...line, quantity: clamp(action.quantity, line.stock) } : line,
        ),
      }
    case 'refresh': {
      const { id, name, price, stock, imageUrl } = action.product
      return {
        lines: state.lines.map((line) =>
          line.productId === id ? { ...line, name, price, stock, imageUrl, quantity: clamp(line.quantity, stock) } : line,
        ),
      }
    }
    case 'remove':
      return { lines: state.lines.filter((line) => line.productId !== action.productId) }
    case 'clear':
      return { lines: [] }
  }
}

export const cartTotal = (state: CartState) =>
  Math.round(state.lines.reduce((sum, line) => sum + line.price * line.quantity, 0) * 100) / 100

export const cartCount = (state: CartState) => state.lines.reduce((sum, line) => sum + line.quantity, 0)
