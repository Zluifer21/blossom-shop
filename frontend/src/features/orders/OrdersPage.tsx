import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import {
  Accordion, AccordionDetails, AccordionSummary, Alert, Box, Chip, Stack, Table, TableBody, TableCell,
  TableHead, TableRow, Typography,
} from '@mui/material'
import { useLocation } from 'react-router'
import { EmptyState } from '../../components/EmptyState'
import { ErrorAlert } from '../../components/ErrorAlert'
import { Loader } from '../../components/Loader'
import { ProductArt } from '../../components/ProductArt'
import { formatDate, formatPrice } from '../../lib/format'
import { useAsync } from '../../lib/useAsync'
import { getMyOrders } from './api'

export function OrdersPage() {
  const location = useLocation()
  const placedOrderId = (location.state as { placedOrderId?: number } | null)?.placedOrderId
  const orders = useAsync(getMyOrders, 'orders')

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>My orders</Typography>
      {placedOrderId && <Alert severity="success" sx={{ mb: 2 }}>Order #{placedOrderId} was placed.</Alert>}
      {orders.loading && <Loader label="Loading orders" />}
      {orders.error && <ErrorAlert message={orders.error} onRetry={orders.reload} />}
      {!orders.loading && !orders.error && orders.data?.length === 0 && (
        <EmptyState title="You have no orders yet" />
      )}
      {!orders.loading && !orders.error && orders.data?.map((order) => (
        <Accordion key={order.id} defaultExpanded={order.id === placedOrderId}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ width: '100%', alignItems: { sm: 'center' } }}>
              <Typography sx={{ fontWeight: 600 }}>Order #{order.id}</Typography>
              <Typography color="text.secondary">{formatDate(order.createdAt)}</Typography>
              <Chip size="small" color="secondary" label={order.status} />
              <Typography sx={{ ml: { sm: 'auto' }, pr: 2 }}>{formatPrice(order.total)}</Typography>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Table size="small" aria-label={`Items of order ${order.id}`}>
              <TableHead>
                <TableRow>
                  <TableCell>Product</TableCell>
                  <TableCell align="right">Quantity</TableCell>
                  <TableCell align="right">Unit price</TableCell>
                  <TableCell align="right">Subtotal</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.productId}>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                        <ProductArt name={item.productName} sx={{ width: 48, flexShrink: 0, borderRadius: 0.5, display: { xs: 'none', sm: 'grid' } }} />
                        <span>{item.productName}</span>
                      </Stack>
                    </TableCell>
                    <TableCell align="right">{item.quantity}</TableCell>
                    <TableCell align="right">{formatPrice(item.unitPrice)}</TableCell>
                    <TableCell align="right">{formatPrice(item.subtotal)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  )
}
