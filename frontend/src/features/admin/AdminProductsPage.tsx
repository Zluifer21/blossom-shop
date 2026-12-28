import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Pagination, Paper, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import { useState } from 'react'
import { ErrorAlert } from '../../components/ErrorAlert'
import { Loader } from '../../components/Loader'
import { ProductImage } from '../../components/ProductImage'
import { errorMessage } from '../../lib/api'
import { formatPrice } from '../../lib/format'
import type { Product } from '../../lib/types'
import { useAsync } from '../../lib/useAsync'
import { getCategories, searchProducts } from '../products/api'
import { deleteProduct } from './api'
import { ProductFormDialog } from './ProductFormDialog'

export function AdminProductsPage() {
  const [name, setName] = useState('')
  const [page, setPage] = useState(0)
  const products = useAsync(() => searchProducts({ name, page }), `${page}:${name}`)
  const categories = useAsync(getCategories, 'categories')
  // 'new' creates, a product edits it, null closes the form.
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Product | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ severity: 'success' | 'error'; text: string } | null>(null)

  const confirmDelete = async (product: Product) => {
    setBusy(true)
    try {
      await deleteProduct(product.id)
      setMessage({ severity: 'success', text: `${product.name} was deleted.` })
      if (page > 0 && products.data?.content.length === 1) setPage(page - 1)
      else products.reload()
    } catch (error) {
      setMessage({ severity: 'error', text: errorMessage(error) })
    } finally {
      setBusy(false)
      setDeleting(null)
    }
  }

  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2, gap: 2 }}>
        <Typography variant="h4" component="h1">Manage products</Typography>
        <Button variant="contained" startIcon={<AddIcon />} disabled={!categories.data}
          onClick={() => { setMessage(null); setEditing('new') }}>New product</Button>
      </Stack>
      <TextField size="small" label="Search by name" value={name} sx={{ mb: 2, width: { xs: '100%', sm: 320 }, bgcolor: 'background.paper' }}
        onChange={(event) => { setName(event.target.value); setPage(0) }} />
      {message && <Alert severity={message.severity} sx={{ mb: 2 }} onClose={() => setMessage(null)}>{message.text}</Alert>}
      {categories.error && <ErrorAlert message={categories.error} onRetry={categories.reload} />}
      {products.error && <ErrorAlert message={products.error} onRetry={products.reload} />}
      {!products.data && products.loading && <Loader />}
      {products.data && (
        <TableContainer component={Paper}>
          <Table aria-label="Products">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Category</TableCell>
                <TableCell align="right">Price</TableCell>
                <TableCell align="right">Stock</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.data.content.map((product) => (
                <TableRow key={product.id}>
                  <TableCell sx={{ fontWeight: 600 }}>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <ProductImage name={product.name} src={product.imageUrl} width={120} sx={{ width: 48, aspectRatio: '1', borderRadius: 1, flexShrink: 0 }} />
                      <span>{product.name}</span>
                    </Stack>
                  </TableCell>
                  <TableCell>{product.category.name}</TableCell>
                  <TableCell align="right">{formatPrice(product.price)}</TableCell>
                  <TableCell align="right">{product.stock}</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <IconButton aria-label={`Edit ${product.name}`} disabled={products.loading || !categories.data}
                      onClick={() => { setMessage(null); setEditing(product) }}><EditIcon /></IconButton>
                    <IconButton aria-label={`Delete ${product.name}`} disabled={products.loading}
                      onClick={() => { setMessage(null); setDeleting(product) }}><DeleteIcon /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {products.data.content.length === 0 && (
                <TableRow><TableCell colSpan={5} align="center">No products found.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {products.data && products.data.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination color="primary" count={products.data.totalPages} page={page + 1} onChange={(_, next) => setPage(next - 1)} />
        </Box>
      )}
      {editing && categories.data && (
        <ProductFormDialog product={editing === 'new' ? undefined : editing} categories={categories.data}
          onClose={() => { setEditing(null); products.reload() }}
          onSaved={(saved) => { setEditing(null); setMessage({ severity: 'success', text: `${saved.name} was saved.` }); products.reload() }} />
      )}
      {deleting && (
        <Dialog open onClose={() => setDeleting(null)}>
          <DialogTitle>Delete {deleting.name}?</DialogTitle>
          <DialogContent>This can't be undone. Products that are part of an order can't be deleted.</DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button color="inherit" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button color="error" variant="contained" disabled={busy} onClick={() => confirmDelete(deleting)}>Delete</Button>
          </DialogActions>
        </Dialog>
      )}
    </Box>
  )
}
