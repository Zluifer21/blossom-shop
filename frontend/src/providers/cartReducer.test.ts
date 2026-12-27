import { cartCount, cartReducer, cartTotal, type CartState } from './cartReducer'

const mug = { id: 1, name: 'Mug', price: 12.5, stock: 3 }
const lamp = { id: 2, name: 'Lamp', price: 27.9, stock: 10 }
const empty: CartState = { lines: [] }

describe('cartReducer', () => {
  it('adds a product and merges repeated adds into one line', () => {
    let state = cartReducer(empty, { type: 'add', product: mug, quantity: 1 })
    state = cartReducer(state, { type: 'add', product: mug, quantity: 1 })

    expect(state.lines).toHaveLength(1)
    expect(state.lines[0].quantity).toBe(2)
  })

  it('never goes above the stock or below 1', () => {
    let state = cartReducer(empty, { type: 'add', product: mug, quantity: 10 })
    expect(state.lines[0].quantity).toBe(3)

    state = cartReducer(state, { type: 'setQuantity', productId: 1, quantity: 0 })
    expect(state.lines[0].quantity).toBe(1)
  })

  it('removes a line and clears the cart', () => {
    let state = cartReducer(empty, { type: 'add', product: mug, quantity: 1 })
    state = cartReducer(state, { type: 'add', product: lamp, quantity: 2 })
    state = cartReducer(state, { type: 'remove', productId: 1 })
    expect(state.lines.map((line) => line.name)).toEqual(['Lamp'])

    expect(cartReducer(state, { type: 'clear' }).lines).toEqual([])
  })

  it('computes count and total in cents without float drift', () => {
    let state = cartReducer(empty, { type: 'add', product: mug, quantity: 2 })
    state = cartReducer(state, { type: 'add', product: lamp, quantity: 3 })

    expect(cartCount(state)).toBe(5)
    expect(cartTotal(state)).toBe(108.7)
  })

  it('keeps whole units and refreshes price and stock', () => {
    let state = cartReducer(empty, { type: 'add', product: lamp, quantity: 2.7 })
    expect(state.lines[0].quantity).toBe(2)

    state = cartReducer(state, { type: 'refresh', product: { ...lamp, price: 30, stock: 1 } })
    expect(state.lines[0]).toMatchObject({ price: 30, stock: 1, quantity: 1 })
  })
})
