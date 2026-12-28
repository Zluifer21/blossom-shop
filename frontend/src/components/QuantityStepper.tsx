import AddIcon from '@mui/icons-material/Add'
import RemoveIcon from '@mui/icons-material/Remove'
import { Box, IconButton, InputBase } from '@mui/material'
import { useState } from 'react'

interface Props {
  value: number
  max: number
  /** What is being counted, used in the accessible names. */
  name: string
  onChange: (quantity: number) => void
  disabled?: boolean
  /** 0 lets the minus button take the product out. */
  min?: 0 | 1
}

/** Minus, a typable number and plus. What is being typed is kept apart, so the field can be emptied and retyped. */
export function QuantityStepper({ value, max, name, onChange, disabled, min = 1 }: Props) {
  // null means nothing is being typed, so the field shows the real quantity.
  const [draft, setDraft] = useState<string | null>(null)
  const set = (quantity: number) => {
    setDraft(null)
    onChange(Math.max(min, Math.min(quantity, max)))
  }

  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0, border: 1, borderColor: 'divider',
      borderRadius: 999, bgcolor: 'background.paper' }}>
      <IconButton size="small" aria-label={`Less ${name}`} disabled={disabled || value <= min} onClick={() => set(value - 1)}>
        <RemoveIcon fontSize="small" />
      </IconButton>
      <InputBase type="number" value={draft ?? String(value)} disabled={disabled}
        inputProps={{ min: 1, max, step: 1, 'aria-label': `Quantity of ${name}` }}
        sx={{ width: 34, fontWeight: 700, '& input': { textAlign: 'center', p: 0, MozAppearance: 'textfield' },
          '& input::-webkit-inner-spin-button, & input::-webkit-outer-spin-button': { WebkitAppearance: 'none', m: 0 } }}
        onBlur={() => setDraft(null)}
        onChange={(event) => {
          const typed = Number(event.target.value)
          if (!Number.isInteger(typed) || typed < 1) setDraft(event.target.value)
          else set(typed)
        }} />
      <IconButton size="small" aria-label={`More ${name}`} disabled={disabled || value >= max} onClick={() => set(value + 1)}>
        <AddIcon fontSize="small" />
      </IconButton>
    </Box>
  )
}
