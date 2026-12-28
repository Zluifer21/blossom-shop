import ShoppingCartIcon from '@mui/icons-material/ShoppingCartOutlined'
import { Box, Button, Card, Chip, Link, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { ProductImage } from '../../components/ProductImage'
import { QuantityStepper } from '../../components/QuantityStepper'
import { formatPrice } from '../../lib/format'
import type { Product } from '../../lib/types'
import { useCart } from '../../providers/CartProvider'
import { MAX_PER_PRODUCT } from '../../providers/cartReducer'

const LOW_STOCK = 10

export function ProductCard({ product }: { product: Product }) {
  const { add, lines, setQuantity: setCartQuantity, remove } = useCart()
  const inCart = lines.find((line) => line.productId === product.id)?.quantity ?? 0
  const soldOut = product.stock === 0
  const [quantity, setQuantity] = useState(1)
  const path = `/products/${product.id}`

  const max = Math.max(1, Math.min(product.stock, MAX_PER_PRODUCT))

  const badge = soldOut ? { label: 'Sold out', color: '#5a5f6b', bg: '#e7e8ec' }
    : product.stock <= LOW_STOCK ? { label: `Only ${product.stock} left`, color: '#8a4b00', bg: '#ffedc2' }
      : product.type === 'DIGITAL' ? { label: 'Digital download', color: '#14407a', bg: '#dcebff' } : null

  return (
    <Card component="article" sx={{ height: '100%', display: 'flex', flexDirection: 'column', p: 1.25, borderRadius: 2.5,
      transition: 'box-shadow .15s, border-color .15s', '&:hover': { borderColor: '#b9bdc7', boxShadow: '0 8px 24px rgba(22,24,29,.10)' } }}>
      <Box sx={{ position: 'relative' }}>
        {/* The name below is the accessible link, so this one is skipped by keyboard and screen readers. */}
        <Box component={RouterLink} to={path} tabIndex={-1} aria-hidden="true" sx={{ display: 'block' }}>
          <ProductImage name={product.name} src={product.imageUrl} sx={{ aspectRatio: '1', borderRadius: 1.5 }} />
        </Box>
        {badge && (
          <Chip size="small" label={badge.label}
            sx={{ position: 'absolute', top: 8, left: 8, bgcolor: badge.bg, color: badge.color, fontWeight: 700 }} />
        )}
      </Box>
      <Box sx={{ px: 0.75, pt: 1.5, pb: 0.5, display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <Typography variant="h6" component="h2" sx={{ fontSize: '1.05rem', lineHeight: 1.3 }}>
          <Link component={RouterLink} to={path} color="inherit" underline="hover">{product.name}</Link>
        </Typography>
        <Typography variant="body2" color="text.secondary"
          sx={{ mt: 0.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {product.description}
        </Typography>
        <Box sx={{ mt: 'auto', pt: 1.5 }}>
          <Typography component="p" sx={{ fontSize: '1.35rem', fontWeight: 800 }}>{formatPrice(product.price)}</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1.25, alignItems: 'center' }}>
            {/* Once the product is in the cart, the same control changes what the cart holds. */}
            {inCart > 0 ? (
              <>
                <QuantityStepper name={product.name} value={inCart} min={0} max={max}
                  onChange={(next) => (next === 0 ? remove(product.id) : setCartQuantity(product.id, next))} />
                <Button fullWidth variant="outlined" component={RouterLink} to="/cart" startIcon={<ShoppingCartIcon />}
                  sx={{ borderRadius: 999 }}>
                  In cart
                </Button>
              </>
            ) : (
              <>
                <QuantityStepper name={product.name} value={quantity} disabled={soldOut} max={max} onChange={setQuantity} />
                <Button fullWidth variant="contained" disabled={soldOut} aria-label={`Add ${product.name} to cart`}
                  startIcon={<ShoppingCartIcon />} sx={{ borderRadius: 999 }}
                  onClick={() => { add(product, quantity); setQuantity(1) }}>
                  Add
                </Button>
              </>
            )}
          </Stack>
        </Box>
      </Box>
    </Card>
  )
}
