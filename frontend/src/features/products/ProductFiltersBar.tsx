import { MenuItem, Paper, Stack, TextField } from '@mui/material'
import { useEffect, useState } from 'react'
import type { Category } from '../../lib/types'
import type { ProductFilters } from './api'

interface Props {
  value: ProductFilters
  categories: Category[]
  onChange: (next: ProductFilters) => void
}

const DEBOUNCE_MS = 300

function priceRangeError(min?: string, max?: string): string | null {
  if (min && Number(min) < 0) return 'Min price must be 0 or more'
  if (max && Number(max) < 0) return 'Max price must be 0 or more'
  if (min && max && Number(min) > Number(max)) return "Min price can't be above max price"
  return null
}

/** Name and prices are debounced so the list doesn't reload on every key press. */
export function ProductFiltersBar({ value, categories, onChange }: Props) {
  const [draft, setDraft] = useState(value)
  const rangeError = priceRangeError(draft.minPrice, draft.maxPrice)

  // When the filters change from outside (back button, links), reset the draft during render.
  const valueKey = JSON.stringify([value.name, value.categoryId, value.minPrice, value.maxPrice])
  const [syncedKey, setSyncedKey] = useState(valueKey)
  if (valueKey !== syncedKey) {
    setSyncedKey(valueKey)
    setDraft(value)
  }

  useEffect(() => {
    if (rangeError) return
    const changed = draft.name !== value.name || draft.minPrice !== value.minPrice || draft.maxPrice !== value.maxPrice
    if (!changed) return
    const timer = setTimeout(() => onChange({ ...draft, page: 0 }), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [draft.name, draft.minPrice, draft.maxPrice]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <TextField label="Search by name" value={draft.name ?? ''} fullWidth
          onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
        <TextField select label="Category" value={draft.categoryId ?? ''} sx={{ minWidth: 180 }}
          onChange={(event) => onChange({ ...draft, categoryId: event.target.value, page: 0 })}>
          <MenuItem value="">All categories</MenuItem>
          {categories.map((category) => (
            <MenuItem key={category.id} value={String(category.id)}>{category.name}</MenuItem>
          ))}
        </TextField>
        <TextField label="Min price" type="number" value={draft.minPrice ?? ''} sx={{ minWidth: 130 }}
          slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
          error={!!rangeError} onChange={(event) => setDraft({ ...draft, minPrice: event.target.value })} />
        <TextField label="Max price" type="number" value={draft.maxPrice ?? ''} sx={{ minWidth: 130 }}
          slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
          error={!!rangeError} helperText={rangeError ?? undefined}
          onChange={(event) => setDraft({ ...draft, maxPrice: event.target.value })} />
      </Stack>
    </Paper>
  )
}
