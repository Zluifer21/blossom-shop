import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import type { Role } from '../lib/types'
import { useAuth } from '../providers/AuthProvider'
import { EmptyState } from './EmptyState'
import { Loader } from './Loader'

export function ProtectedRoute({ children, role }: { children: ReactNode; role?: Role }) {
  const { isAuthenticated, restoring, user } = useAuth()
  const location = useLocation()
  if (restoring) return <Loader />
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  // Only hides the screen: the API is what enforces the role.
  if (role && user?.role !== role) {
    return <EmptyState title="You don't have access to this page">Log in with an administrator account.</EmptyState>
  }
  return <>{children}</>
}
