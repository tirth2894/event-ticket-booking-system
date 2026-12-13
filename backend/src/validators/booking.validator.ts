import { z } from 'zod';
import { paginationQuerySchema } from './pagination.validator';

export const bookTicketsSchema = z
  .object({
    tickets: z
      .number({ required_error: 'Number of tickets is required' })
      .int('Number of tickets must be a whole number')
      .min(1, 'Number of tickets must be at least 1')
      .max(100_000, 'Cannot exceed 100,000 tickets per booking'),
  })
  .strict();

export const listBookingsQuerySchema = z
  .object({
    status: z.enum(['confirmed', 'cancelled']).optional(),
  })
  .merge(paginationQuerySchema);

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
