import AddIcon from '@mui/icons-material/Add'
import CheckIcon from '@mui/icons-material/Check'
import { Box, Button, Link, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { ProductArt } from '../../components/ProductArt'
import { formatPrice } from '../../lib/format'
import type { Product } from '../../lib/types'
import { useCart } from '../../providers/CartProvider'

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart()
  const soldOut = product.stock === 0
  const [added, setAdded] = useState(false)
  const path = `/products/${product.id}`

  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => setAdded(false), 1600)
    return () => clearTimeout(timer)
  }, [added])

  return (
    <Box component="article" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* The name below is the accessible link, so this one is skipped by keyboard and screen readers. */}
      <Box component={RouterLink} to={path} tabIndex={-1} aria-hidden="true"
        sx={{ display: 'block', borderRadius: 1.5, transition: 'transform .18s ease', '&:hover': { transform: 'translateY(-4px)' } }}>
        <ProductArt name={product.name} category={product.category.name} />
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
        {product.category.name}{product.type === 'DIGITAL' && ', digital download'}
      </Typography>
      <Typography variant="h6" component="h2" sx={{ lineHeight: 1.3, fontSize: '1.05rem' }}>
        <Link component={RouterLink} to={path} color="inherit" underline="hover">{product.name}</Link>
      </Typography>
      <Stack direction="row" spacing={1} sx={{ mt: 'auto', pt: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6" component="p">{formatPrice(product.price)}</Typography>
        <Button variant={added ? 'contained' : 'outlined'} disabled={soldOut}
          startIcon={added ? <CheckIcon /> : <AddIcon />} aria-label={`Add ${product.name} to cart`}
          onClick={() => { add(product); setAdded(true) }}>
          {soldOut ? 'Sold out' : added ? 'Added' : 'Add'}
        </Button>
      </Stack>
    </Box>
  )
}
