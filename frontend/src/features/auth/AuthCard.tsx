import { Box, Paper, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { ProductImage } from '../../components/ProductImage'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Paper sx={{ maxWidth: 860, mx: 'auto', display: 'grid', gridTemplateColumns: { md: '1fr 1fr' }, overflow: 'hidden', borderRadius: 1 }}>
      <ProductImage name="Mechanical Keyboard" width={900} sx={{ display: { xs: 'none', md: 'grid' }, aspectRatio: 'auto', height: '100%' }} />
      <Box sx={{ p: { xs: 3, sm: 5 } }}>
        <Typography variant="h4" component="h1" sx={{ mb: 3 }}>{title}</Typography>
        {children}
      </Box>
    </Paper>
  )
}
