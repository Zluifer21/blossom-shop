import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import {
  Accordion, AccordionDetails, AccordionSummary, Box, Chip, Stack, Typography,
} from '@mui/material'
import { useLocation } from 'react-router'
import { EmptyState } from '../../components/EmptyState'
import { ErrorAlert } from '../../components/ErrorAlert'
import { Loader } from '../../components/Loader'
import { ProductImage } from '../../components/ProductImage'
import { formatDate, formatPrice } from '../../lib/format'
import { useAsync } from '../../lib/useAsync'
import { getMyOrders } from './api'
import { OrderPlaced } from './OrderPlaced'
import { OrderReceipt } from './OrderReceipt'

export function OrdersPage() {
  const location = useLocation()
  const placedOrderId = (location.state as { placedOrderId?: number } | null)?.placedOrderId
  const orders = useAsync(getMyOrders, 'orders')

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>My orders</Typography>
      {placedOrderId && <OrderPlaced orderId={placedOrderId} order={orders.data?.find((order) => order.id === placedOrderId)} />}
      {orders.loading && <Loader label="Loading orders" />}
      {orders.error && <ErrorAlert message={orders.error} onRetry={orders.reload} />}
      {!orders.loading && !orders.error && orders.data?.length === 0 && (
        <EmptyState title="You have no orders yet" />
      )}
      {!orders.loading && !orders.error && orders.data?.map((order) => (
        <Accordion key={order.id} disableGutters defaultExpanded={order.id === placedOrderId}
          sx={{ mb: 1.5, borderRadius: 3, overflow: 'hidden', '&::before': { display: 'none' } }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ py: 1 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ width: '100%', alignItems: { sm: 'center' }, pr: 2 }}>
              <Box sx={{ minWidth: 190 }}>
                <Typography sx={{ fontWeight: 700 }}>Order #{order.id}</Typography>
                <Typography variant="body2" color="text.secondary">{formatDate(order.createdAt)}</Typography>
              </Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                {order.items.slice(0, 4).map((item) => (
                  <ProductImage key={item.productId} name={item.productName} src={item.imageUrl} width={120} sx={{ width: 48, aspectRatio: '1', borderRadius: 1 }} />
                ))}
                {order.items.length > 4 && <Typography variant="body2" color="text.secondary">+{order.items.length - 4}</Typography>}
              </Stack>
              <Chip size="small" label={order.status.charAt(0) + order.status.slice(1).toLowerCase()}
                sx={{ alignSelf: { xs: 'flex-start', sm: 'center' }, ml: { sm: 'auto' }, bgcolor: '#dcf3e6', color: '#134d31', fontWeight: 700 }} />
              <Typography sx={{ fontWeight: 800, fontSize: '1.15rem', minWidth: 90, textAlign: { sm: 'right' } }}>{formatPrice(order.total)}</Typography>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <OrderReceipt order={order} />
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  )
}
