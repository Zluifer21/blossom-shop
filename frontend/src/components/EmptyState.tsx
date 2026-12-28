import SearchOffIcon from '@mui/icons-material/SearchOff'
import { Box, Typography } from '@mui/material'
import type { ReactNode } from 'react'

export function EmptyState({ title, icon = <SearchOffIcon />, children }: { title: string; icon?: ReactNode; children?: ReactNode }) {
  return (
    <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
      <Box aria-hidden="true" sx={{ width: 80, height: 80, mx: 'auto', mb: 2.5, borderRadius: '50%', bgcolor: 'grey.100',
        display: 'grid', placeItems: 'center', color: 'primary.main', '& svg': { fontSize: 36 } }}>
        {icon}
      </Box>
      <Typography variant="h6" color="text.primary" gutterBottom>{title}</Typography>
      {children}
    </Box>
  )
}
