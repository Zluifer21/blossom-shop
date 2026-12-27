import { Box, Grid, Pagination, Typography } from '@mui/material'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { EmptyState } from '../../components/EmptyState'
import { ErrorAlert } from '../../components/ErrorAlert'
import { Loader } from '../../components/Loader'
import { useAsync } from '../../lib/useAsync'
import { getCategories, searchProducts, type ProductFilters } from './api'
import { ProductCard } from './ProductCard'
import { ProductFiltersBar } from './ProductFiltersBar'

const FILTER_KEYS = ['name', 'categoryId', 'minPrice', 'maxPrice'] as const

/** Filters live in the URL, so refresh, back and shared links keep them. */
export function ProductsPage() {
  const [params, setParams] = useSearchParams()
  const filters = useMemo<ProductFilters>(() => ({
    name: params.get('name') ?? '',
    categoryId: params.get('categoryId') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    page: Number(params.get('page') ?? 0),
  }), [params])

  const categories = useAsync(getCategories, 'categories')
  const products = useAsync(() => searchProducts(filters), params.toString())

  const updateFilters = (next: ProductFilters) => {
    const query = new URLSearchParams()
    FILTER_KEYS.forEach((key) => { if (next[key]) query.set(key, String(next[key])) })
    if (next.page) query.set('page', String(next.page))
    setParams(query)
  }

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>Products</Typography>
      <ProductFiltersBar value={filters} categories={categories.data ?? []} onChange={updateFilters} />

      {products.loading && <Loader label="Loading products" />}
      {products.error && <ErrorAlert message={products.error} onRetry={products.reload} />}
      {!products.loading && !products.error && products.data?.content.length === 0 && (
        <EmptyState title="No products match these filters">Try another name or a wider price range.</EmptyState>
      )}
      {!products.loading && !products.error && products.data && products.data.content.length > 0 && (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {products.data.totalElements} {products.data.totalElements === 1 ? 'product' : 'products'}
          </Typography>
          <Grid container spacing={3}>
            {products.data.content.map((product) => (
              <Grid key={product.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                <ProductCard product={product} />
              </Grid>
            ))}
          </Grid>
          {products.data.totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination count={products.data.totalPages} page={(filters.page ?? 0) + 1}
                onChange={(_, page) => updateFilters({ ...filters, page: page - 1 })} />
            </Box>
          )}
        </>
      )}
    </Box>
  )
}
