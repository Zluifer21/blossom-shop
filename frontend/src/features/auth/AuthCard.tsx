import { Box, Paper, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { ProductImage } from '../../components/ProductImage'

// Decoration, not a product's photo, so it comes straight from Unsplash (https://unsplash.com/license).
const PHOTO = 'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?fit=crop&auto=format&q=75'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Paper sx={{ maxWidth: 860, mx: 'auto', display: 'grid', gridTemplateColumns: { md: '1fr 1fr' }, overflow: 'hidden', borderRadius: 1 }}>
      <ProductImage name="" src={PHOTO} width={900} sx={{ display: { xs: 'none', md: 'grid' }, aspectRatio: 'auto', height: '100%' }} />
      <Box sx={{ p: { xs: 3, sm: 5 } }}>
        <Typography variant="h4" component="h1" sx={{ mb: 3 }}>{title}</Typography>
        {children}
      </Box>
    </Paper>
  )
}
