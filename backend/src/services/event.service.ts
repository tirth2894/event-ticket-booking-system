import { FilterQuery } from 'mongoose';
import { AppError } from '../middlewares/errorHandler';
import { Booking } from '../models/Booking';
import { Event, IEvent } from '../models/Event';
import {
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';
import {
  buildPaginationMeta,
  PaginationMeta,
  PaginationParams,
} from '../validators/pagination.validator';

export interface PaginatedResult<T> {
  items: T[];
  pagination?: PaginationMeta;
}

async function findPaginatedEvents(
  filter: FilterQuery<IEvent>,
  { page, limit }: PaginationParams = {},
): Promise<PaginatedResult<Record<string, unknown>>> {
  if (page !== undefined || limit !== undefined) {
    const currentPage = page ?? 1;
    const currentLimit = limit ?? 10;
    const [events, total] = await Promise.all([
      Event.find(filter)
        .sort({ dateTime: 1 })
        .skip((currentPage - 1) * currentLimit)
        .limit(currentLimit),
      Event.countDocuments(filter),
    ]);

    return {
      items: events.map((event) => event.toJSON()),
      pagination: buildPaginationMeta(currentPage, currentLimit, total),
    };
  }

  const events = await Event.find(filter).sort({ dateTime: 1 });
  return {
    items: events.map((event) => event.toJSON()),
  };
}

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
    city: input.city,
    state: input.state,
    country: input.country,
    category: input.category,
    dateTime: new Date(input.dateTime),
    ticketPrice: input.ticketPrice,
    seatsAvailable: input.seatsAvailable,
  });

  return event.toJSON();
}

/**
 * Lists upcoming events (or all events when includePast is true for admins), ordered chronologically.
 */
export async function getUpcomingEvents(
  includePast = false,
  pagination?: PaginationParams,
) {
  const filter: FilterQuery<IEvent> = includePast
    ? {}
    : { dateTime: { $gt: new Date() } };
  return findPaginatedEvents(filter, pagination);
}

/**
 * Searches upcoming events using safe escaped regex and range filters.
 */
export async function searchEvents(query: SearchEventsQuery) {
  const hasInvertedPrice =
    query.minPrice !== undefined &&
    query.maxPrice !== undefined &&
    query.minPrice > query.maxPrice;
  const hasInvertedDates =
    Boolean(query.startDate && query.endDate) &&
    new Date(query.startDate as string) > new Date(query.endDate as string);

  if (hasInvertedPrice || hasInvertedDates) {
    if (query.page !== undefined || query.limit !== undefined) {
      return {
        items: [],
        pagination: buildPaginationMeta(query.page ?? 1, query.limit ?? 10, 0),
      };
    }
    return { items: [] };
  }

  const filter: FilterQuery<IEvent> = {};

  if (query.name) {
    filter.name = { $regex: escapeRegex(query.name), $options: 'i' };
  }

  if (query.venue) {
    filter.venue = { $regex: escapeRegex(query.venue), $options: 'i' };
  }

  if (query.city) {
    filter.city = { $regex: escapeRegex(query.city), $options: 'i' };
  }

  if (query.state) {
    filter.state = { $regex: escapeRegex(query.state), $options: 'i' };
  }

  if (query.country) {
    filter.country = { $regex: escapeRegex(query.country), $options: 'i' };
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

  return findPaginatedEvents(filter, {
    page: query.page,
    limit: query.limit,
  });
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
  if (input.city !== undefined) event.city = input.city;
  if (input.state !== undefined) event.state = input.state;
  if (input.country !== undefined) event.country = input.country;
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
 * Deletes an event by ID, rejecting deletion if active confirmed bookings exist.
 */
export async function deleteEvent(eventId: string): Promise<void> {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  const hasConfirmedBookings = await Booking.exists({
    event: eventId,
    status: 'confirmed',
  });
  if (hasConfirmedBookings) {
    throw new AppError(
      'Cannot delete an event with active confirmed bookings',
      409,
    );
  }

  await Event.findByIdAndDelete(eventId);
}

/**
 * Returns aggregate sales and inventory statistics for administrators.
 */
export async function getAdminEventStats() {
  const now = new Date();
  const [salesRows, events] = await Promise.all([
    Booking.aggregate<{
      _id: unknown;
      ticketsSold: number;
      bookingsCount: number;
      totalRevenue: number;
    }>([
      { $match: { status: 'confirmed' } },
      {
        $group: {
          _id: '$event',
          ticketsSold: { $sum: '$tickets' },
          bookingsCount: { $sum: 1 },
          totalRevenue: { $sum: '$totalPrice' },
        },
      },
    ]),
    Event.find().select('dateTime seatsAvailable').lean(),
  ]);

  const perEvent: Record<
    string,
    { ticketsSold: number; bookingsCount: number; totalRevenue: number }
  > = {};

  let totalTicketsSold = 0;
  let totalRevenue = 0;

  for (const row of salesRows) {
    if (!row._id) continue;
    const id = String(row._id);
    const roundedRevenue = Number(row.totalRevenue.toFixed(2));
    perEvent[id] = {
      ticketsSold: row.ticketsSold,
      bookingsCount: row.bookingsCount,
      totalRevenue: roundedRevenue,
    };
    totalTicketsSold += row.ticketsSold;
    totalRevenue += roundedRevenue;
  }

  let upcomingEvents = 0;
  let openSeats = 0;
  let soldOutUpcoming = 0;

  for (const evt of events) {
    if (new Date(evt.dateTime) > now) {
      upcomingEvents += 1;
      openSeats += evt.seatsAvailable;
      if (evt.seatsAvailable === 0) {
        soldOutUpcoming += 1;
      }
    }
  }

  return {
    totals: {
      totalEvents: events.length,
      upcomingEvents,
      openSeats,
      soldOutUpcoming,
      totalTicketsSold,
      totalRevenue: Number(totalRevenue.toFixed(2)),
    },
    perEvent,
  };
}

/**
 * Lists bookings and sales summary for a specific event (Admin).
 */
export async function getEventBookingsForAdmin(eventId: string) {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  const bookings = await Booking.find({ event: eventId })
    .populate('user', 'name email phone')
    .sort({ bookedAt: -1 });

  let ticketsSold = 0;
  let totalRevenue = 0;
  let confirmedBookingsCount = 0;
  let cancelledBookingsCount = 0;

  for (const b of bookings) {
    if (b.status === 'confirmed') {
      confirmedBookingsCount += 1;
      ticketsSold += b.tickets;
      totalRevenue += b.totalPrice;
    } else {
      cancelledBookingsCount += 1;
    }
  }

  return {
    event: event.toJSON(),
    summary: {
      ticketsSold,
      confirmedBookingsCount,
      cancelledBookingsCount,
      totalRevenue: Number(totalRevenue.toFixed(2)),
    },
    bookings: bookings.map((b) => b.toJSON()),
  };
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
