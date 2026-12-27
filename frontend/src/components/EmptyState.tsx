import { Box, Typography } from '@mui/material'
import type { ReactNode } from 'react'

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}>
      <Typography variant="h6" gutterBottom>{title}</Typography>
      {children}
    </Box>
  )
}
