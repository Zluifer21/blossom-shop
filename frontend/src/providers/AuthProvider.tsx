import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, refreshSession, setAuthToken, setRenewedHandler, setUnauthorizedHandler } from '../lib/api'
import type { AuthResponse, User } from '../lib/types'

/** Says only that somebody logged in here, so visitors without a session don't ask the API for one. */
export const SESSION_HINT = 'shop.session'

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  /** True while a session from an earlier visit is being recovered. */
  restoring: boolean
  signIn: (response: AuthResponse) => void
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * The access token is kept in memory only. What survives a reload is the refresh token, in an
 * HttpOnly cookie that scripts, including injected ones, can't read.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [restoring, setRestoring] = useState(() => localStorage.getItem(SESSION_HINT) !== null)

  const signIn = useCallback((response: AuthResponse) => {
    localStorage.setItem(SESSION_HINT, '1')
    setAuthToken(response.token)
    setUser(response.user)
  }, [])

  const forget = useCallback(() => {
    localStorage.removeItem(SESSION_HINT)
    setAuthToken(null)
    setUser(null)
  }, [])

  const signOut = useCallback(() => {
    // If this fails the cookie stays until it expires, but this browser no longer asks to use it.
    api.post('/auth/logout').catch(() => {})
    forget()
  }, [forget])

  useEffect(() => {
    setUnauthorizedHandler(forget)
    // Also covers another tab having logged in as someone else.
    setRenewedHandler((session) => setUser(session.user))
    return () => {
      setUnauthorizedHandler(null)
      setRenewedHandler(null)
    }
  }, [forget])

  useEffect(() => {
    if (localStorage.getItem(SESSION_HINT) === null) return
    let active = true
    refreshSession()
      .then((session) => {
        if (!active) return
        if (session) signIn(session)
        else forget()
      })
      .catch(() => {}) // server unreachable: the next visit tries again
      .finally(() => { if (active) setRestoring(false) })
    return () => { active = false }
  }, [signIn, forget])

  const value = useMemo(
    () => ({ user, isAuthenticated: user !== null, restoring, signIn, signOut }),
    [user, restoring, signIn, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
