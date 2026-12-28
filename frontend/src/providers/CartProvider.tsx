import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import type { Product } from '../lib/types'
import { cartCount, cartReducer, cartTotal, type CartLine, type CartState } from './cartReducer'

const STORAGE_KEY = 'shop.cart'

interface CartContextValue {
  lines: CartLine[]
  count: number
  total: number
  add: (product: Pick<Product, 'id' | 'name' | 'price' | 'stock' | 'imageUrl'>, quantity?: number) => void
  setQuantity: (productId: number, quantity: number) => void
  refresh: (product: Pick<Product, 'id' | 'name' | 'price' | 'stock' | 'imageUrl'>) => void
  remove: (productId: number) => void
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

function isValidLine(line: CartLine): boolean {
  return Number.isInteger(line?.productId) && Number.isInteger(line.quantity) && line.quantity >= 1
    && typeof line.name === 'string' && Number.isFinite(line.price) && Number.isFinite(line.stock)
}

function loadCart(): CartState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const stored = raw ? (JSON.parse(raw) as Partial<CartState>) : null
    // localStorage can hold anything, including carts saved by an older version.
    return { lines: Array.isArray(stored?.lines) ? stored.lines.filter(isValidLine) : [] }
  } catch {
    return { lines: [] }
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, loadCart)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  const value = useMemo<CartContextValue>(
    () => ({
      lines: state.lines,
      count: cartCount(state),
      total: cartTotal(state),
      add: (product, quantity = 1) => dispatch({ type: 'add', product, quantity }),
      setQuantity: (productId, quantity) => dispatch({ type: 'setQuantity', productId, quantity }),
      refresh: (product) => dispatch({ type: 'refresh', product }),
      remove: (productId) => dispatch({ type: 'remove', productId }),
      clear: () => dispatch({ type: 'clear' }),
    }),
    [state],
  )
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
