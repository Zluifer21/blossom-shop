import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').pipe(z.email('Enter a valid email')),
  password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Name is required').max(120, 'Use 120 characters or fewer'),
    email: z.string().trim().min(1, 'Email is required').pipe(z.email('Enter a valid email')),
    password: z.string().min(8, 'Use at least 8 characters').max(72, 'Use 72 characters or fewer')
      // The API's limit is in bytes: accented letters and emojis take more than one.
      .refine((value) => new TextEncoder().encode(value).length <= 72, 'Use a shorter password'),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>
