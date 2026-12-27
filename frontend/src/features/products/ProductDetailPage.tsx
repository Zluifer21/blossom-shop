import { Alert, Box, Button, Chip, Paper, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router'
import { ErrorAlert } from '../../components/ErrorAlert'
import { Loader } from '../../components/Loader'
import { formatPrice } from '../../lib/format'
import { useAsync } from '../../lib/useAsync'
import { useCart } from '../../providers/CartProvider'
import { MAX_PER_PRODUCT } from '../../providers/cartReducer'
import { getProduct } from './api'

export function ProductDetailPage() {
  const { id = '' } = useParams()
  const product = useAsync(() => getProduct(id), id)
  const { add } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  if (product.loading) return <Loader label="Loading product" />
  if (product.error || !product.data) {
    return <ErrorAlert message={product.error ?? 'Product not found'} onRetry={product.reload} />
  }

  const item = product.data
  const max = Math.min(item.stock, MAX_PER_PRODUCT)
  const validQuantity = Number.isInteger(quantity) && quantity >= 1 && quantity <= max

  return (
    <Box>
      <Button component={RouterLink} to="/" sx={{ mb: 2 }}>← Back to products</Button>
      <Paper sx={{ p: { xs: 3, md: 4 } }}>
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
          <Chip label={item.category.name} />
          <Chip variant="outlined" label={item.type === 'DIGITAL' ? 'Digital' : 'Physical'} />
        </Stack>
        <Typography variant="h4" component="h1" gutterBottom>{item.name}</Typography>
        <Typography variant="h5" color="primary" gutterBottom>{formatPrice(item.price)}</Typography>
        <Typography sx={{ mb: 2 }}>{item.description}</Typography>
        <Typography variant="body2" color="text.secondary">
          {item.type === 'PHYSICAL' ? `Weight: ${item.weightKg} kg` : `License: ${item.licenseType}`}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {item.stock > 0 ? `${item.stock} in stock` : 'Sold out'}
        </Typography>

        {added && <Alert severity="success" sx={{ mb: 2 }}>Added to your cart.</Alert>}
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
          <TextField label="Quantity" type="number" value={quantity} sx={{ width: 120 }}
            slotProps={{ htmlInput: { min: 1, max } }}
            error={!validQuantity && item.stock > 0}
            helperText={!validQuantity && item.stock > 0 ? `1 to ${max}` : undefined}
            onChange={(event) => { setAdded(false); setQuantity(Number(event.target.value)) }} />
          <Button variant="contained" size="large" disabled={!validQuantity}
            onClick={() => { add(item, quantity); setAdded(true) }}>
            Add to cart
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}
