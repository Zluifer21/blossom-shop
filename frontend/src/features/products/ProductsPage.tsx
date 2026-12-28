import { Box, Grid, Pagination, Skeleton, Typography } from '@mui/material'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { EmptyState } from '../../components/EmptyState'
import { ErrorAlert } from '../../components/ErrorAlert'
import { useAsync } from '../../lib/useAsync'
import { getCategories, searchProducts, type ProductFilters } from './api'
import { ProductCard } from './ProductCard'
import { ProductFiltersBar } from './ProductFiltersBar'

const FILTER_KEYS = ['name', 'categoryId', 'minPrice', 'maxPrice'] as const
const COLUMNS = { xs: 12, sm: 6, lg: 4 }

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
  const category = categories.data?.find((item) => String(item.id) === filters.categoryId)

  const updateFilters = (next: ProductFilters) => {
    const query = new URLSearchParams()
    FILTER_KEYS.forEach((key) => { if (next[key]) query.set(key, String(next[key])) })
    if (next.page) query.set('page', String(next.page))
    setParams(query)
  }

  return (
    <Box>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>{category?.name ?? 'All products'}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { md: '240px minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}>
      <ProductFiltersBar value={filters} categories={categories.data ?? []} onChange={updateFilters} />
      <Box>

      {products.loading && (
        <Grid container spacing={2} role="status" aria-label="Loading products">
          {[0, 1, 2, 3].map((index) => (
            <Grid key={index} size={COLUMNS}>
              <Skeleton variant="rounded" sx={{ height: 'auto', aspectRatio: '4 / 3' }} />
              <Skeleton sx={{ mt: 1.5 }} width="40%" />
              <Skeleton width="75%" />
            </Grid>
          ))}
        </Grid>
      )}
      {products.error && <ErrorAlert message={products.error} onRetry={products.reload} />}
      {!products.loading && !products.error && products.data?.content.length === 0 && (
        <EmptyState title="No products match these filters">Try another name or a wider price range.</EmptyState>
      )}
      {!products.loading && !products.error && products.data && products.data.content.length > 0 && (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {products.data.totalElements} {products.data.totalElements === 1 ? 'product' : 'products'}
          </Typography>
          <Grid container spacing={2}>
            {products.data.content.map((product) => (
              <Grid key={product.id} size={COLUMNS}>
                <ProductCard product={product} />
              </Grid>
            ))}
          </Grid>
          {products.data.totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}>
              <Pagination color="primary" count={products.data.totalPages} page={(filters.page ?? 0) + 1}
                onChange={(_, page) => updateFilters({ ...filters, page: page - 1 })} />
            </Box>
          )}
        </>
      )}
      </Box>
      </Box>
    </Box>
  )
}
