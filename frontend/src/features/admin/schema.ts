import { z } from 'zod'

// Numbers stay as text while they are typed; the same limits as the API.
const decimal = (value: string, pattern: RegExp) => pattern.test(value.trim())

export const productSchema = z
  .object({
    type: z.enum(['PHYSICAL', 'DIGITAL']),
    name: z.string().trim().min(1, 'Name is required').max(150, 'Use 150 characters or fewer'),
    description: z.string().trim().max(2000, 'Use 2000 characters or fewer'),
    price: z.string().refine((v) => decimal(v, /^\d{1,10}(\.\d{1,2})?$/), 'Enter a price, such as 12.50'),
    stock: z.string().refine((v) => decimal(v, /^\d{1,9}$/), 'Enter a whole number, 0 or more'),
    categoryId: z.string().min(1, 'Choose a category'),
    weightKg: z.string(),
    licenseType: z.string().trim().max(40, 'Use 40 characters or fewer'),
  })
  .superRefine((values, context) => {
    if (values.type === 'PHYSICAL' && !(decimal(values.weightKg, /^\d{1,5}(\.\d{1,3})?$/) && Number(values.weightKg) > 0)) {
      context.addIssue({ code: 'custom', path: ['weightKg'], message: 'Enter a weight above 0' })
    }
    if (values.type === 'DIGITAL' && !values.licenseType) {
      context.addIssue({ code: 'custom', path: ['licenseType'], message: 'License type is required' })
    }
  })

export type ProductValues = z.infer<typeof productSchema>
