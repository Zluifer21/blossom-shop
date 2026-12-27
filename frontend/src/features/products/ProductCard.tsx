import { Button, Card, CardActions, CardContent, Chip, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router'
import { formatPrice } from '../../lib/format'
import type { Product } from '../../lib/types'
import { useCart } from '../../providers/CartProvider'

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart()
  const soldOut = product.stock === 0

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ flexGrow: 1 }}>
        <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
          <Chip size="small" label={product.category.name} />
          <Chip size="small" variant="outlined" label={product.type === 'DIGITAL' ? 'Digital' : 'Physical'} />
        </Stack>
        <Typography variant="h6" component="h2">{product.name}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{product.description}</Typography>
        <Typography variant="h6" color="primary">{formatPrice(product.price)}</Typography>
        {soldOut && <Typography variant="body2" color="error">Sold out</Typography>}
      </CardContent>
      <CardActions>
        <Button component={RouterLink} to={`/products/${product.id}`}>Details</Button>
        <Button variant="contained" disabled={soldOut} onClick={() => add(product)}>Add to cart</Button>
      </CardActions>
    </Card>
  )
}
