import SearchIcon from '@mui/icons-material/Search'
import { Box, Button, FormHelperText, InputAdornment, Paper, Stack, TextField, Typography } from '@mui/material'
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

  const options = [{ id: '', name: 'All products' }, ...categories.map((category) => ({ id: String(category.id), name: category.name }))]

  return (
    <Paper component="aside" sx={{ p: 2, position: { md: 'sticky' }, top: { md: 88 } }}>
      <Stack spacing={2}>
        <TextField label="Search by name" value={draft.name ?? ''} fullWidth size="small"
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
          onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
        <Box>
          <Typography component="h2" sx={{ fontWeight: 700, mb: 0.5 }}>Category</Typography>
          <Stack role="group" aria-label="Category" direction={{ xs: 'row', md: 'column' }} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
            {options.map((option) => {
              const selected = (draft.categoryId ?? '') === option.id
              return (
                <Button key={option.id} aria-pressed={selected} variant={selected ? 'contained' : 'text'}
                  sx={{ justifyContent: 'flex-start', fontWeight: selected ? 700 : 500 }}
                  onClick={() => onChange({ ...draft, categoryId: option.id, page: 0 })}>
                  {option.name}
                </Button>
              )
            })}
          </Stack>
        </Box>
        <Box>
          <Typography component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>Price</Typography>
          <Stack direction="row" spacing={1}>
            <TextField label="Min price" type="number" size="small" value={draft.minPrice ?? ''}
              slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
              error={!!rangeError} onChange={(event) => setDraft({ ...draft, minPrice: event.target.value })} />
            <TextField label="Max price" type="number" size="small" value={draft.maxPrice ?? ''}
              slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
              error={!!rangeError} onChange={(event) => setDraft({ ...draft, maxPrice: event.target.value })} />
          </Stack>
          {rangeError && <FormHelperText error>{rangeError}</FormHelperText>}
        </Box>
      </Stack>
    </Paper>
  )
}
