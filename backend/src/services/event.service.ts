import { FilterQuery } from 'mongoose';
import { AppError } from '../middlewares/errorHandler';
import { Event, IEvent } from '../models/Event';
import {
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function ensureUniqueEventCode(
  eventCode: string,
  excludeEventId?: string,
): Promise<void> {
  const query: FilterQuery<IEvent> = {
    eventCode: { $regex: `^${escapeRegex(eventCode)}$`, $options: 'i' },
  };
  if (excludeEventId) {
    query._id = { $ne: excludeEventId };
  }

  const duplicate = await Event.exists(query);
  if (duplicate) {
    throw new AppError(`Event code '${eventCode}' already exists`, 409);
  }
}

/**
 * Creates a new event after verifying eventCode uniqueness.
 */
export async function createEvent(input: CreateEventInput) {
  await ensureUniqueEventCode(input.eventCode);

  const event = await Event.create({
    eventCode: input.eventCode,
    name: input.name,
    venue: input.venue,
    category: input.category,
    dateTime: new Date(input.dateTime),
    ticketPrice: input.ticketPrice,
    seatsAvailable: input.seatsAvailable,
  });

  return event.toJSON();
}

/**
 * Lists all upcoming events ordered chronologically.
 */
export async function getUpcomingEvents() {
  const events = await Event.find({ dateTime: { $gt: new Date() } }).sort({
    dateTime: 1,
  });
  return events.map((event) => event.toJSON());
}

/**
 * Searches upcoming events using safe escaped regex and range filters.
 */
export async function searchEvents(query: SearchEventsQuery) {
  const filter: FilterQuery<IEvent> = {};

  if (query.name) {
    filter.name = { $regex: escapeRegex(query.name), $options: 'i' };
  }

  if (query.venue) {
    filter.venue = { $regex: escapeRegex(query.venue), $options: 'i' };
  }

  if (query.category) {
    filter.category = query.category;
  }

  const now = new Date();
  const dateFilter: Record<string, Date> = { $gt: now };
  if (query.startDate) {
    const start = new Date(query.startDate);
    if (start > now) {
      delete dateFilter.$gt;
      dateFilter.$gte = start;
    }
  }
  if (query.endDate) {
    dateFilter.$lte = new Date(query.endDate);
  }
  filter.dateTime = dateFilter;

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.ticketPrice = {
      ...(query.minPrice !== undefined ? { $gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { $lte: query.maxPrice } : {}),
    };
  }

  const events = await Event.find(filter).sort({ dateTime: 1 });
  return events.map((event) => event.toJSON());
}

/**
 * Updates an event while enforcing unique eventCode and explicit field allowlisting.
 */
export async function updateEvent(eventId: string, input: UpdateEventInput) {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  if (input.eventCode !== undefined) {
    await ensureUniqueEventCode(input.eventCode, eventId);
    event.eventCode = input.eventCode;
  }
  if (input.name !== undefined) event.name = input.name;
  if (input.venue !== undefined) event.venue = input.venue;
  if (input.category !== undefined) event.category = input.category;
  if (input.dateTime !== undefined) event.dateTime = new Date(input.dateTime);
  if (input.ticketPrice !== undefined) event.ticketPrice = input.ticketPrice;
  if (input.seatsAvailable !== undefined) {
    event.seatsAvailable = input.seatsAvailable;
  }

  await event.save();
  return event.toJSON();
}

/**
 * Deletes an event by ID.
 */
export async function deleteEvent(eventId: string): Promise<void> {
  const deleted = await Event.findByIdAndDelete(eventId);
  if (!deleted) {
    throw new AppError('Event not found', 404);
  }
}

/**
 * Atomically adds seats to an existing event.
 */
export async function addSeatsToEvent(eventId: string, seats: number) {
  const updatedEvent = await Event.findByIdAndUpdate(
    eventId,
    { $inc: { seatsAvailable: seats } },
    { new: true, runValidators: true },
  );

  if (!updatedEvent) {
    throw new AppError('Event not found', 404);
  }

  return updatedEvent.toJSON();
}
