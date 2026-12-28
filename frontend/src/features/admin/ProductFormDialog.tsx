import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField } from '@mui/material'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { errorMessage } from '../../lib/api'
import type { Category, Product } from '../../lib/types'
import { deleteProductImage, saveProduct, uploadProductImage } from './api'
import { PhotoField, type PhotoChange } from './PhotoField'
import { productSchema, type ProductValues } from './schema'

interface Props {
  /** Missing when a new product is being created. */
  product?: Product
  categories: Category[]
  onClose: () => void
  onSaved: (saved: Product) => void
}

export function ProductFormDialog({ product: initial, categories, onClose, onSaved }: Props) {
  // Replaced after a save, so retrying a failed photo updates that product instead of creating another.
  const [product, setProduct] = useState(initial)
  const [photo, setPhoto] = useState<PhotoChange>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const { register, control, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProductValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      type: product?.type ?? 'PHYSICAL',
      name: product?.name ?? '',
      description: product?.description ?? '',
      price: product ? String(product.price) : '',
      stock: product ? String(product.stock) : '',
      categoryId: product ? String(product.category.id) : '',
      weightKg: product?.weightKg != null ? String(product.weightKg) : '',
      licenseType: product?.licenseType ?? '',
    },
  })
  const type = useWatch({ control, name: 'type' })

  const onSubmit = async (values: ProductValues) => {
    setServerError(null)
    let saved: Product
    try {
      saved = await saveProduct(values, product)
    } catch (error) {
      setServerError(errorMessage(error))
      return
    }
    setProduct(saved)
    try {
      if (photo === 'remove') saved = await deleteProductImage(saved.id)
      else if (photo) saved = await uploadProductImage(saved.id, photo)
      onSaved(saved)
    } catch (error) {
      setServerError(`The product was saved, but not its photo. ${errorMessage(error)}`)
    }
  }

  const field = (name: keyof ProductValues) => ({
    ...register(name), error: !!errors[name], helperText: errors[name]?.message,
  })

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle>{product ? `Edit ${product.name}` : 'New product'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <TextField select label="Type" defaultValue={product?.type ?? 'PHYSICAL'} disabled={!!product} {...register('type')}>
              <MenuItem value="PHYSICAL">Physical</MenuItem>
              <MenuItem value="DIGITAL">Digital</MenuItem>
            </TextField>
            <PhotoField name={product?.name ?? ''} current={product?.imageUrl} value={photo} onChange={setPhoto} />
            <TextField label="Name" {...field('name')} />
            <TextField label="Description" multiline minRows={2} {...field('description')} />
            <Stack direction="row" spacing={2}>
              <TextField fullWidth label="Price (USD)" slotProps={{ htmlInput: { inputMode: 'decimal' } }} {...field('price')} />
              <TextField fullWidth label="Stock" slotProps={{ htmlInput: { inputMode: 'numeric' } }} {...field('stock')} />
            </Stack>
            <TextField select label="Category" defaultValue={product ? String(product.category.id) : ''} {...field('categoryId')}>
              {categories.map((category) => <MenuItem key={category.id} value={String(category.id)}>{category.name}</MenuItem>)}
            </TextField>
            {type === 'PHYSICAL'
              ? <TextField key="weight" label="Weight (kg)" slotProps={{ htmlInput: { inputMode: 'decimal' } }} {...field('weightKg')} />
              : <TextField key="license" label="License type" {...field('licenseType')} />}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Save'}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
