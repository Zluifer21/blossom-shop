import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { setAuthToken, setUnauthorizedHandler } from '../lib/api'
import type { AuthResponse, User } from '../lib/types'

const STORAGE_KEY = 'shop.auth'

interface AuthState {
  token: string
  expiresAt: string
  user: User
}

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  signIn: (response: AuthResponse) => void
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * Keeps the token in memory and in sessionStorage, so a page refresh keeps you logged in
 * but closing the tab logs you out. Production would use an HttpOnly cookie instead.
 */
function readStoredAuth(): AuthState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const stored = JSON.parse(raw) as AuthState
    if (new Date(stored.expiresAt).getTime() <= Date.now()) {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }
    return stored
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState | null>(() => {
    const stored = readStoredAuth()
    setAuthToken(stored?.token ?? null)
    return stored
  })

  const signIn = useCallback((response: AuthResponse) => {
    const next = { token: response.token, expiresAt: response.expiresAt, user: response.user }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setAuthToken(next.token)
    setAuth(next)
  }, [])

  const signOut = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY)
    setAuthToken(null)
    setAuth(null)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(signOut)
    return () => setUnauthorizedHandler(null)
  }, [signOut])

  const value = useMemo(
    () => ({ user: auth?.user ?? null, isAuthenticated: auth !== null, signIn, signOut }),
    [auth, signIn, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
