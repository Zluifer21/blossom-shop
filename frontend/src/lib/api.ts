import axios, { AxiosError } from 'axios'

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

export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? 'http://localhost:8080'}/api`,
  timeout: 10000,
  adapter: 'fetch',
})

let currentToken: string | null = null
let onUnauthorized: (() => void) | null = null

/** Called by AuthProvider, so the client always sends the latest token. */
export function setAuthToken(token: string | null) {
  currentToken = token
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

api.interceptors.request.use((config) => {
  if (currentToken) {
    config.headers.Authorization = `Bearer ${currentToken}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ProblemDetail>) => {
    const status = error.response?.status ?? 0
    // An expired or invalid token on a protected call logs the user out.
    if (status === 401 && currentToken && !error.config?.url?.startsWith('/auth/')) {
      onUnauthorized?.()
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
