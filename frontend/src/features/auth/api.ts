import { api } from '../../lib/api'
import type { AuthResponse } from '../../lib/types'
import type { LoginValues, RegisterValues } from './schemas'

export async function login(values: LoginValues): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', values)
  return data
}

export async function register(values: RegisterValues): Promise<AuthResponse> {
  const { fullName, email, password } = values
  const { data } = await api.post<AuthResponse>('/auth/register', { fullName, email, password })
  return data
}
