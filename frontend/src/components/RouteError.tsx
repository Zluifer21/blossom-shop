import { Button } from '@mui/material'
import { EmptyState } from './EmptyState'

/** Shown instead of the router's developer error screen. */
export function RouteError() {
  return (
    <EmptyState title="This page couldn't be loaded">
      <Button variant="contained" sx={{ mt: 2 }} onClick={() => window.location.reload()}>Reload</Button>
    </EmptyState>
  )
}
