import SearchIcon from '@mui/icons-material/Search'
import { Box, Chip, InputAdornment, Stack, TextField } from '@mui/material'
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

  const options = [{ id: '', name: 'All' }, ...categories.map((category) => ({ id: String(category.id), name: category.name }))]

  return (
    <Box sx={{ mb: 3 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: 'flex-start' }}>
        <TextField label="Search by name" value={draft.name ?? ''} fullWidth size="small" sx={{ bgcolor: 'background.paper' }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
          onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
        <Stack direction="row" spacing={1.5} sx={{ width: { xs: '100%', md: 'auto' } }}>
          <TextField label="Min price" type="number" size="small" value={draft.minPrice ?? ''} sx={{ width: { xs: '50%', md: 130 } }}
            slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
            error={!!rangeError} onChange={(event) => setDraft({ ...draft, minPrice: event.target.value })} />
          <TextField label="Max price" type="number" size="small" value={draft.maxPrice ?? ''} sx={{ width: { xs: '50%', md: 130 } }}
            slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
            error={!!rangeError} helperText={rangeError ?? undefined}
            onChange={(event) => setDraft({ ...draft, maxPrice: event.target.value })} />
        </Stack>
      </Stack>
      <Stack direction="row" role="group" aria-label="Category" sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }}>
        {options.map((option) => {
          const selected = (draft.categoryId ?? '') === option.id
          return (
            <Chip key={option.id} label={option.name} clickable aria-pressed={selected}
              color={selected ? 'primary' : 'default'} variant={selected ? 'filled' : 'outlined'}
              sx={{ height: 40, borderRadius: 999, px: 1, fontWeight: 600 }}
              onClick={() => onChange({ ...draft, categoryId: option.id, page: 0 })} />
          )
        })}
      </Stack>
    </Box>
  )
}
