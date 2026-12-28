import CheckIcon from '@mui/icons-material/Check'
import { Box, Paper, Stack, Typography } from '@mui/material'
import { formatDate, formatPrice } from '../../lib/format'
import type { Order } from '../../lib/types'

/** Shown right after checkout. The details appear once the history has loaded. */
export function OrderPlaced({ orderId, order }: { orderId: number; order?: Order }) {
  const items = order?.items.reduce((sum, item) => sum + item.quantity, 0)
  const details = order
    ? [['Order number', `#${order.id}`], ['Placed on', formatDate(order.createdAt)], ['Items', String(items)], ['Total', formatPrice(order.total)]]
    : []

  return (
    <Paper role="status" sx={{ maxWidth: 560, mx: 'auto', mb: 4, p: { xs: 3, sm: 4 }, textAlign: 'center', borderRadius: 3 }}>
      <Box aria-hidden="true" sx={{ width: 56, height: 56, mx: 'auto', mb: 1.5, borderRadius: '50%', bgcolor: '#dcf3e6',
        color: 'primary.main', display: 'grid', placeItems: 'center' }}>
        <CheckIcon fontSize="large" />
      </Box>
      <Typography variant="h5" component="h2">Thank you for your order</Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5 }}>Order #{orderId} was placed.</Typography>
      {details.length > 0 && (
        <Stack component="dl" spacing={1} sx={{ mt: 3, mb: 0, p: 2, borderRadius: 2, bgcolor: '#eef7f1' }}>
          {details.map(([label, value]) => (
            <Stack key={label} direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
              <Typography component="dt" color="text.secondary">{label}</Typography>
              <Typography component="dd" sx={{ m: 0, fontWeight: 700 }}>{value}</Typography>
            </Stack>
          ))}
        </Stack>
      )}
    </Paper>
  )
}
