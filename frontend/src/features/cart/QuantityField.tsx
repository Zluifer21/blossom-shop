import { TextField } from '@mui/material'
import { useState } from 'react'
import { MAX_PER_PRODUCT, type CartLine } from '../../providers/cartReducer'

/** Keeps what is being typed apart from the cart, so the field can be emptied and retyped. */
export function QuantityField({ line, onChange }: { line: CartLine; onChange: (quantity: number) => void }) {
  // null means nothing is being typed, so the field shows the cart's quantity.
  const [draft, setDraft] = useState<string | null>(null)
  const max = Math.min(line.stock, MAX_PER_PRODUCT)

  return (
    <TextField type="number" size="small" value={draft ?? String(line.quantity)} sx={{ width: 90 }}
      slotProps={{ htmlInput: { min: 1, max, step: 1, 'aria-label': `Quantity of ${line.name}` } }}
      onBlur={() => setDraft(null)}
      onChange={(event) => {
        const value = Number(event.target.value)
        if (!Number.isInteger(value) || value < 1) {
          setDraft(event.target.value)
          return
        }
        setDraft(null)
        onChange(value)
      }} />
  )
}
