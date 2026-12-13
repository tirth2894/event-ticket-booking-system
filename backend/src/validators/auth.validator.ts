import { z } from 'zod';

const phoneRegex = /^\+?[0-9][0-9\s()-]{6,19}$/;

function hasValidDigitCount(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export const registerSchema = z
  .object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Invalid email address')
      .max(255),
    phone: z
      .string()
      .trim()
      .regex(phoneRegex, 'Please enter a valid phone number')
      .refine(
        hasValidDigitCount,
        'Phone number must contain between 7 and 15 digits',
      )
      .optional(),
    city: z
      .string()
      .trim()
      .min(1, 'City cannot be empty')
      .max(100, 'City must be at most 100 characters')
      .optional(),
    country: z
      .string()
      .trim()
      .min(1, 'Country cannot be empty')
      .max(100, 'Country must be at most 100 characters')
      .optional(),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters'),
    role: z.enum(['user', 'admin']).optional(),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Invalid email address'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(1, 'Password is required')
      .max(128),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
