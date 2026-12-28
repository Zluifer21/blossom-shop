import { Box, Paper, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { ProductArt } from '../../components/ProductArt'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Paper sx={{ maxWidth: 860, mx: 'auto', display: 'grid', gridTemplateColumns: { md: '1fr 1fr' }, overflow: 'hidden', borderRadius: 2 }}>
      <Box sx={{ display: { xs: 'none', md: 'grid' }, gridTemplateColumns: '1fr 1fr', alignContent: 'center', gap: 2, p: 3, bgcolor: '#f0f2fb' }}>
        <ProductArt name="Wireless Headphones" category="Electronics" />
        <ProductArt name="Clean Code" category="Books" />
        <ProductArt name="Ceramic Coffee Mug" category="Home" />
        <ProductArt name="Password Manager Family" category="Software" />
      </Box>
      <Box sx={{ p: { xs: 3, sm: 5 } }}>
        <Typography variant="h4" component="h1" sx={{ mb: 3 }}>{title}</Typography>
        {children}
      </Box>
    </Paper>
  )
}
