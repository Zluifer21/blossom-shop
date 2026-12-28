import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router'
import { ErrorAlert } from '../../components/ErrorAlert'
import { Loader } from '../../components/Loader'
import { ProductImage } from '../../components/ProductImage'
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
      <Button component={RouterLink} to="/" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>Back to products</Button>
      <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1.1fr 1fr' }, gap: { xs: 3, md: 6 }, alignItems: 'start' }}>
        <ProductImage name={item.name} src={item.imageUrl} width={1100} sx={{ borderRadius: 1, border: 1, borderColor: 'divider' }} />
        <Box>
          <Typography color="text.secondary">
            {item.category.name}{item.type === 'DIGITAL' && ', digital download'}
          </Typography>
          <Typography variant="h4" component="h1" gutterBottom>{item.name}</Typography>
          <Typography variant="h4" component="p" sx={{ mb: 2 }}>{formatPrice(item.price)}</Typography>
          <Typography sx={{ mb: 3, maxWidth: '60ch' }}>{item.description}</Typography>
          <Paper sx={{ p: 3 }}>
            {added && <Alert severity="success" sx={{ mb: 2 }}>Added to your cart.</Alert>}
            <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
              <TextField label="Quantity" type="number" value={quantity} sx={{ width: 110 }}
                slotProps={{ htmlInput: { min: 1, max } }}
                error={!validQuantity && item.stock > 0}
                helperText={!validQuantity && item.stock > 0 ? `1 to ${max}` : undefined}
                onChange={(event) => { setAdded(false); setQuantity(Number(event.target.value)) }} />
              <Button variant="contained" size="large" fullWidth disabled={!validQuantity} sx={{ height: 56 }}
                onClick={() => { add(item, quantity); setAdded(true) }}>
                Add to cart
              </Button>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              {item.stock > 0 ? `${item.stock} in stock` : 'Sold out'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {item.type === 'PHYSICAL' ? `Weight: ${item.weightKg} kg` : `License: ${item.licenseType}`}
            </Typography>
          </Paper>
        </Box>
      </Box>
    </Box>
  )
}
