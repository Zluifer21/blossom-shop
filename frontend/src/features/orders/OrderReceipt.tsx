import PrintIcon from '@mui/icons-material/PrintOutlined'
import { Box, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { useRef } from 'react'
import { ProductImage } from '../../components/ProductImage'
import { formatDate, formatPrice } from '../../lib/format'
import type { Order } from '../../lib/types'

const PRINTING = 'printing'

/** One order laid out as a receipt. Printing leaves only this block on the page (see theme.ts). */
export function OrderReceipt({ order }: { order: Order }) {
  const receipt = useRef<HTMLDivElement>(null)

  const print = () => {
    const node = receipt.current
    if (!node) return
    node.classList.add(PRINTING)
    window.addEventListener('afterprint', () => node.classList.remove(PRINTING), { once: true })
    window.print()
  }

  return (
    <Box ref={receipt} sx={{ borderTop: 4, borderColor: 'primary.main', pt: 2.5 }}>
      <Typography variant="h6">Receipt for order #{order.id}</Typography>
      <Typography variant="body2" color="text.secondary">Shop · {formatDate(order.createdAt)}</Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ my: 2, p: 2.5, borderRadius: 2, bgcolor: '#eef7f1', gap: 2,
        justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
        <Box>
          <Typography variant="body2" color="text.secondary">Order total</Typography>
          <Typography variant="h4" component="p" color="primary.dark">{formatPrice(order.total)}</Typography>
        </Box>
        <Button className="no-print" variant="outlined" startIcon={<PrintIcon />} onClick={print}>Print or save as PDF</Button>
      </Stack>
      <Table aria-label={`Items of order ${order.id}`} sx={{ '& td, & th': { px: { xs: 0.5, sm: 1 } } }}>
        <TableHead>
          <TableRow sx={{ '& th': { borderBottom: '2px solid', borderColor: 'text.primary' } }}>
            <TableCell>Item</TableCell>
            <TableCell align="right">Amount</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {order.items.map((item) => (
            <TableRow key={item.productId}>
              <TableCell>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <ProductImage name={item.productName} src={item.imageUrl} width={120} loading="eager"
                    sx={{ width: 56, flexShrink: 0, borderRadius: 1 }} />
                  <Box>
                    <Typography sx={{ fontWeight: 600 }}>{item.productName}</Typography>
                    <Typography variant="body2" color="text.secondary">{item.quantity} × {formatPrice(item.unitPrice)}</Typography>
                  </Box>
                </Stack>
              </TableCell>
              <TableCell align="right">{formatPrice(item.subtotal)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Stack direction="row" spacing={4} sx={{ justifyContent: 'flex-end', mt: 2, px: { xs: 0.5, sm: 1 } }}>
        <Typography variant="h6" component="p">Total</Typography>
        <Typography variant="h6" component="p">{formatPrice(order.total)}</Typography>
      </Stack>
    </Box>
  )
}
