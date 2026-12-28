import { Alert, CircularProgress } from '@mui/material'
import { useSyncExternalStore } from 'react'
import { isWaking, subscribeToWaking } from '../lib/serverWake'

export function ServerWakingNotice() {
  const waking = useSyncExternalStore(subscribeToWaking, isWaking)
  if (!waking) return null
  return (
    <Alert severity="info" icon={<CircularProgress size={20} />} sx={{ mb: 2 }}>
      The server is waking up. This free demo sleeps when idle, so it can take a minute or two.
    </Alert>
  )
}
