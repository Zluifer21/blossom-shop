import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import ShoppingBagIcon from '@mui/icons-material/ShoppingBagOutlined'
import {
  Alert, Box, Button, Divider, IconButton, Link, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Typography,
} from '@mui/material'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import { EmptyState } from '../../components/EmptyState'
import { ProductImage } from '../../components/ProductImage'
import { QuantityStepper } from '../../components/QuantityStepper'
import { ApiError, errorMessage } from '../../lib/api'
import { formatPrice } from '../../lib/format'
import { useAuth } from '../../providers/AuthProvider'
import { useCart } from '../../providers/CartProvider'
import { MAX_PER_PRODUCT } from '../../providers/cartReducer'
import { createOrder } from '../orders/api'
import { checkoutKey, clearCheckoutKey } from '../orders/checkoutKey'
import { getProduct } from '../products/api'

export function CartPage() {
  const { lines, total, count, setQuantity, refresh, remove, clear } = useCart()
  const { isAuthenticated, restoring } = useAuth()
  const navigate = useNavigate()
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The cart can be days old: bring current prices and stock, and drop products that no longer exist.
  useEffect(() => {
    lines.forEach((line) => {
      getProduct(String(line.productId))
        .then(refresh)
        .catch((reason: unknown) => {
          if (reason instanceof ApiError && reason.status === 404) remove(line.productId)
        })
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (lines.length === 0) {
    return (
      <Paper sx={{ maxWidth: 520, mx: 'auto', borderRadius: 3 }}>
        <EmptyState title="Your cart is empty" icon={<ShoppingBagIcon />}>
          <Typography sx={{ mb: 3 }}>Products you add show up here.</Typography>
          <Button component={RouterLink} to="/" variant="contained" size="large" sx={{ borderRadius: 999, px: 4 }}>
            Browse products
          </Button>
        </EmptyState>
      </Paper>
    )
  }

  const checkout = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/cart' } })
      return
    }
    setPlacing(true)
    setError(null)
    try {
      const items = lines.map((line) => ({ productId: line.productId, quantity: line.quantity }))
      const order = await createOrder(items, checkoutKey(items))
      clearCheckoutKey()
      clear()
      navigate('/orders', { state: { placedOrderId: order.id } })
    } catch (reason) {
      setError(errorMessage(reason))
    } finally {
      setPlacing(false)
    }
  }

  // On a phone each row becomes a small block: product and remove on top, quantity and subtotal below.
  const rowLayout = {
    display: { xs: 'grid', md: 'table-row' },
    gridTemplateColumns: '1fr auto',
    gridTemplateAreas: '"product remove" "quantity subtotal"',
    alignItems: 'center',
    borderBottom: { xs: '1px solid #cfd2da', md: 0 },
    '& td': { borderBottom: { xs: 0, md: '1px solid #cfd2da' }, px: { xs: 0, md: 2 }, py: { xs: 1, md: 2 } },
    '&:last-of-type': { borderBottom: 0 },
    '&:last-of-type td': { borderBottom: 0 },
  }

  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 2 }}>
        <Typography variant="h4" component="h1">Your cart</Typography>
        <Typography color="text.secondary">{count} {count === 1 ? 'item' : 'items'}</Typography>
      </Stack>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { lg: 'minmax(0, 1fr) 320px' }, gap: 3, alignItems: 'start' }}>
        <TableContainer component={Paper} sx={{ borderRadius: 3, px: { xs: 2, md: 1 }, py: { xs: 1, md: 1 } }}>
          <Table aria-label="Cart" sx={{ display: { xs: 'block', md: 'table' } }}>
            <TableHead sx={{ display: { xs: 'none', md: 'table-header-group' } }}>
              <TableRow>
                <TableCell>Product</TableCell>
                <TableCell align="center">Quantity</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody sx={{ display: { xs: 'block', md: 'table-row-group' } }}>
              {lines.map((line) => (
                <TableRow key={line.productId} sx={rowLayout}>
                  <TableCell sx={{ gridArea: 'product' }}>
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                      <ProductImage name={line.name} src={line.imageUrl} width={200} sx={{ width: { xs: 72, md: 88 }, aspectRatio: '1', flexShrink: 0, borderRadius: 1.5 }} />
                      <Box>
                        <Typography sx={{ fontWeight: 700 }}>{line.name}</Typography>
                        <Typography variant="body2" color="text.secondary" aria-hidden="true">{formatPrice(line.price)} each</Typography>
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell align="center" sx={{ gridArea: 'quantity', textAlign: { xs: 'left', md: 'center' } }}>
                    <QuantityStepper name={line.name} value={line.quantity} max={Math.min(line.stock, MAX_PER_PRODUCT)}
                      onChange={(quantity) => setQuantity(line.productId, quantity)} />
                  </TableCell>
                  <TableCell align="right" sx={{ gridArea: 'subtotal', fontWeight: 700 }}>
                    {formatPrice(line.price * line.quantity)}
                  </TableCell>
                  <TableCell align="right" sx={{ gridArea: 'remove' }}>
                    <IconButton aria-label={`Remove ${line.name}`} onClick={() => remove(line.productId)}>
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Paper sx={{ p: 3, borderRadius: 3, position: { lg: 'sticky' }, top: { lg: 88 } }}>
          <Typography variant="h6" component="h2" sx={{ mb: 2 }}>Order summary</Typography>
          <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 2 }}>
            <Typography color="text.secondary">Subtotal</Typography>
            <Typography sx={{ fontWeight: 700 }}>{formatPrice(total)}</Typography>
          </Stack>
          <Divider sx={{ mb: 2 }} />
          <Stack direction="row" role="group" aria-label="Order total" sx={{ justifyContent: 'space-between', mb: 2.5 }}>
            <Typography variant="h6" component="p">Total</Typography>
            <Typography variant="h6" component="p">{formatPrice(total)}</Typography>
          </Stack>
          <Button fullWidth variant="contained" size="large" sx={{ borderRadius: 999 }} onClick={checkout} disabled={placing || restoring}
            endIcon={<ArrowForwardIcon />}>
            {placing ? 'Placing order…' : isAuthenticated ? 'Place order' : 'Log in to place order'}
          </Button>
          <Stack spacing={0.5} sx={{ mt: 1.5, alignItems: 'center' }}>
            <Link component={RouterLink} to="/" sx={{ fontWeight: 600, py: 1 }}>Continue shopping</Link>
            <Button color="inherit" size="small" onClick={clear} disabled={placing}>Empty cart</Button>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2, textAlign: 'center' }}>
            Prices and stock are checked again when you place the order.
          </Typography>
        </Paper>
      </Box>
    </Box>
  )
}
