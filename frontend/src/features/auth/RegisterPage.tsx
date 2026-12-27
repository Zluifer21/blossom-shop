import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Button, Link, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import { ApiError, errorMessage } from '../../lib/api'
import { useAuth } from '../../providers/AuthProvider'
import { register as registerUser } from './api'
import { AuthCard } from './AuthCard'
import { registerSchema, type RegisterValues } from './schemas'

export function RegisterPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [serverError, setServerError] = useState<string | null>(null)
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  })

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null)
    try {
      signIn(await registerUser(values))
      navigate(from, { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.code === 'EMAIL_TAKEN') {
        setError('email', { message: error.message })
        return
      }
      // Field errors from the API go under their inputs; anything else shows on top.
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
        Object.entries(error.fieldErrors).forEach(([field, message]) =>
          setError(field as keyof RegisterValues, { message }))
        return
      }
      setServerError(errorMessage(error))
    }
  }

  return (
    <AuthCard title="Create an account">
      <Stack component="form" spacing={2} onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError && <Alert severity="error">{serverError}</Alert>}
        <TextField label="Full name" autoComplete="name" {...register('fullName')}
          error={!!errors.fullName} helperText={errors.fullName?.message} />
        <TextField label="Email" type="email" autoComplete="email" {...register('email')}
          error={!!errors.email} helperText={errors.email?.message} />
        <TextField label="Password" type="password" autoComplete="new-password" {...register('password')}
          error={!!errors.password} helperText={errors.password?.message ?? 'At least 8 characters'} />
        <TextField label="Confirm password" type="password" autoComplete="new-password" {...register('confirmPassword')}
          error={!!errors.confirmPassword} helperText={errors.confirmPassword?.message} />
        <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </Button>
        <Typography variant="body2">
          Already have an account? <Link component={RouterLink} to="/login" state={location.state}>Log in</Link>
        </Typography>
      </Stack>
    </AuthCard>
  )
}
