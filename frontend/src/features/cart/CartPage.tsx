import DeleteIcon from '@mui/icons-material/Delete'
import {
  Alert, Box, Button, IconButton, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Typography,
} from '@mui/material'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import { EmptyState } from '../../components/EmptyState'
import { ApiError, errorMessage } from '../../lib/api'
import { formatPrice } from '../../lib/format'
import { useAuth } from '../../providers/AuthProvider'
import { useCart } from '../../providers/CartProvider'
import { createOrder } from '../orders/api'
import { checkoutKey, clearCheckoutKey } from '../orders/checkoutKey'
import { getProduct } from '../products/api'
import { QuantityField } from './QuantityField'

export function CartPage() {
  const { lines, total, setQuantity, refresh, remove, clear } = useCart()
  const { isAuthenticated } = useAuth()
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
      <EmptyState title="Your cart is empty">
        <Button component={RouterLink} to="/" variant="contained" sx={{ mt: 2 }}>Browse products</Button>
      </EmptyState>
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

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>Cart</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <TableContainer component={Paper}>
        <Table aria-label="Cart">
          <TableHead>
            <TableRow>
              <TableCell>Product</TableCell>
              <TableCell align="right">Price</TableCell>
              <TableCell align="center">Quantity</TableCell>
              <TableCell align="right">Subtotal</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {lines.map((line) => (
              <TableRow key={line.productId}>
                <TableCell>{line.name}</TableCell>
                <TableCell align="right">{formatPrice(line.price)}</TableCell>
                <TableCell align="center">
                  <QuantityField line={line} onChange={(quantity) => setQuantity(line.productId, quantity)} />
                </TableCell>
                <TableCell align="right">{formatPrice(line.price * line.quantity)}</TableCell>
                <TableCell align="right">
                  <IconButton aria-label={`Remove ${line.name}`} onClick={() => remove(line.productId)}>
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 3, justifyContent: 'flex-end', alignItems: { sm: 'center' } }}>
        <Typography variant="h6">Total: {formatPrice(total)}</Typography>
        <Button variant="outlined" onClick={clear} disabled={placing}>Empty cart</Button>
        <Button variant="contained" size="large" onClick={checkout} disabled={placing}>
          {placing ? 'Placing order…' : isAuthenticated ? 'Place order' : 'Log in to place order'}
        </Button>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: 'right' }}>
        Prices and stock are checked again when you place the order.
      </Typography>
    </Box>
  )
}
