import { Paper, Typography } from '@mui/material'
import type { ReactNode } from 'react'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Paper sx={{ maxWidth: 420, mx: 'auto', p: { xs: 3, sm: 4 } }}>
      <Typography variant="h5" component="h1" gutterBottom>{title}</Typography>
      {children}
    </Paper>
  )
}
