import { z } from 'zod';

export const bookTicketsSchema = z
  .object({
    tickets: z
      .number({ required_error: 'Number of tickets is required' })
      .int('Number of tickets must be a whole number')
      .min(1, 'Number of tickets must be at least 1'),
  })
  .strict();

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
