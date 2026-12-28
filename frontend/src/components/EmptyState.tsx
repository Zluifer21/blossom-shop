import { Box, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { ProductArt } from './ProductArt'

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
      <ProductArt name="" sx={{ width: 160, mx: 'auto', mb: 3 }} />
      <Typography variant="h6" color="text.primary" gutterBottom>{title}</Typography>
      {children}
    </Box>
  )
}
