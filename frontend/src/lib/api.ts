import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { waitForServer } from './serverWake'
import type { AuthResponse } from './types'

/** One error shape for the whole app, built from the API's RFC 9457 problem details. */
export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly fieldErrors: Record<string, string>

  constructor(message: string, status: number, code?: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

interface ProblemDetail {
  title?: string
  detail?: string
  status?: number
  code?: string
  errors?: Record<string, string>
}

const API_ORIGIN = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

/** Addresses of files the API serves come relative to it; the ones from an image service are complete. */
export const assetUrl = (url: string) => (url.startsWith('/') ? `${API_ORIGIN}${url}` : url)

const settings = {
  baseURL: `${API_ORIGIN}/api`,
  timeout: 10000,
  adapter: 'fetch',
  withCredentials: true, // lets the refresh cookie travel; scripts can't read it
} as const

export const api = axios.create(settings)

/** Without interceptors, so a failed probe doesn't start another wait. CORS only covers /api. */
const probe = () => axios.get('/categories', settings)

type RetriableConfig = InternalAxiosRequestConfig & { retried?: boolean; renewed?: boolean }

/** No answer, or a gateway error: what a sleeping or restarting server looks like. */
function isUnavailable(error: AxiosError): boolean {
  if (error.code === AxiosError.ERR_CANCELED) return false
  return !error.response || [502, 503, 504].includes(error.response.status)
}

/** Only requests that can't duplicate anything when sent twice. */
function isSafeToRepeat(config: RetriableConfig): boolean {
  return config.method === 'get' || config.url === '/auth/login' || config.url === '/auth/refresh' || Boolean(config.headers['Idempotency-Key'])
}

let currentToken: string | null = null
let onUnauthorized: (() => void) | null = null
let onRenewed: ((session: AuthResponse) => void) | null = null
let refreshing: Promise<AuthResponse | null> | null = null

/** Called by AuthProvider, so the client always sends the latest token. */
export function setAuthToken(token: string | null) {
  currentToken = token
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

export function setRenewedHandler(handler: ((session: AuthResponse) => void) | null) {
  onRenewed = handler
}

/** One tab at a time: a refresh token works once, so two tabs must not send the same one. */
function oneTabAtATime<T>(task: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request('shop.refresh', task) as Promise<T> : task()
}

/**
 * Trades the refresh cookie for a new access token. Resolves to null when there is no valid session,
 * and rejects when that couldn't be found out. Requests that ask at the same time share one call.
 */
export function refreshSession(): Promise<AuthResponse | null> {
  refreshing ??= oneTabAtATime(async () => {
    try {
      // A long wait is better than giving up: the server may already have used the token.
      const { data } = await api.post<AuthResponse>('/auth/refresh', null, { timeout: 90000 })
      currentToken = data.token
      onRenewed?.(data)
      return data
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null
      throw error
    }
  }).finally(() => { refreshing = null })
  return refreshing
}

api.interceptors.request.use((config) => {
  if (currentToken) {
    config.headers.Authorization = `Bearer ${currentToken}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ProblemDetail>) => {
    const config = error.config as RetriableConfig | undefined
    if (config && !config.retried && isUnavailable(error)) {
      const awake = await waitForServer(probe)
      if (awake && isSafeToRepeat(config)) {
        config.retried = true
        return api(config)
      }
      if (awake) {
        return Promise.reject(new ApiError('The server was asleep and is ready now. Please try again.', 0))
      }
    }
    const status = error.response?.status ?? 0
    // The access token is short-lived: get another one and repeat the request, which was never carried out.
    if (status === 401 && currentToken && config && !config.url?.startsWith('/auth/')) {
      if (!config.renewed) {
        config.renewed = true
        const session = await refreshSession().catch(() => undefined)
        if (session) return api(config)
        if (session === null) onUnauthorized?.()
      } else {
        onUnauthorized?.()
      }
    }
    return Promise.reject(toApiError(error))
  },
)

export function toApiError(error: AxiosError<ProblemDetail>): ApiError {
  if (!error.response) {
    return new ApiError("We couldn't reach the server. Check your connection and try again.", 0)
  }
  const body = error.response.data ?? {}
  return new ApiError(
    body.detail ?? body.title ?? 'Something went wrong. Please try again.',
    error.response.status,
    body.code,
    body.errors ?? {},
  )
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}
