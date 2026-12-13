import { z } from 'zod';
import { EVENT_CATEGORIES } from '../models/Event';
import { paginationQuerySchema } from './pagination.validator';

const isoDateSchema = z
  .string({ required_error: 'Date and time is required' })
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid ISO date-time format',
  });

export const createEventSchema = z
  .object({
    eventCode: z
      .string({ required_error: 'Event code is required' })
      .trim()
      .min(1, 'Event code is required')
      .max(50, 'Event code must be at most 50 characters'),
    name: z
      .string({ required_error: 'Event name is required' })
      .trim()
      .min(2, 'Event name must be at least 2 characters')
      .max(150),
    venue: z
      .string({ required_error: 'Venue is required' })
      .trim()
      .min(2, 'Venue must be at least 2 characters')
      .max(150),
    city: z
      .string({ required_error: 'City is required' })
      .trim()
      .min(2, 'City must be at least 2 characters')
      .max(100),
    state: z
      .string({ required_error: 'State is required' })
      .trim()
      .min(2, 'State must be at least 2 characters')
      .max(100),
    country: z
      .string({ required_error: 'Country is required' })
      .trim()
      .min(2, 'Country must be at least 2 characters')
      .max(100),
    category: z.enum(EVENT_CATEGORIES, {
      errorMap: () => ({
        message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
      }),
    }),
    dateTime: isoDateSchema,
    ticketPrice: z
      .number({ required_error: 'Ticket price is required' })
      .finite('Ticket price must be a finite number')
      .min(0, 'Ticket price cannot be negative')
      .max(1_000_000, 'Ticket price cannot exceed 1,000,000'),
    seatsAvailable: z
      .number({ required_error: 'Seats available is required' })
      .int('Seats available must be a whole number')
      .min(0, 'Seats available cannot be negative')
      .max(1_000_000, 'Seats available cannot exceed 1,000,000'),
  })
  .strict();

export const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' },
);

export const addSeatsSchema = z
  .object({
    seats: z
      .number({ required_error: 'Seats count is required' })
      .int('Seats must be a whole number')
      .min(1, 'Seats to add must be at least 1')
      .max(1_000_000, 'Seats to add cannot exceed 1,000,000'),
  })
  .strict();

export const listEventsQuerySchema = z
  .object({
    includePast: z.enum(['true', 'false']).optional(),
  })
  .merge(paginationQuerySchema);

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
}

export const searchEventsQuerySchema = z
  .object({
    name: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    venue: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    city: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    state: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    country: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(100).optional(),
    ),
    category: z.preprocess(
      emptyToUndefined,
      z.enum(EVENT_CATEGORIES).optional(),
    ),
    startDate: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid startDate')
        .optional(),
    ),
    endDate: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid endDate')
        .optional(),
    ),
    minPrice: z.preprocess(
      emptyToUndefined,
      z.coerce.number().finite().min(0).optional(),
    ),
    maxPrice: z.preprocess(
      emptyToUndefined,
      z.coerce.number().finite().min(0).optional(),
    ),
  })
  .merge(paginationQuerySchema);

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
