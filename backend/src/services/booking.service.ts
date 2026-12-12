import mongoose, { FilterQuery } from 'mongoose';
import { AppError } from '../middlewares/errorHandler';
import { Booking, IBooking } from '../models/Booking';
import { Event } from '../models/Event';
import { ListBookingsQuery } from '../validators/booking.validator';
import { buildPaginationMeta } from '../validators/pagination.validator';

const POPULATED_EVENT_FIELDS =
  'eventCode name venue city state country category dateTime ticketPrice seatsAvailable';

/**
 * Atomically reserves seats for an upcoming event and records the booking with price snapshot.
 */
export async function bookEventTickets(
  userId: string,
  eventId: string,
  tickets: number,
) {
  const now = new Date();

  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      dateTime: { $gt: now },
      seatsAvailable: { $gte: tickets },
    },
    { $inc: { seatsAvailable: -tickets } },
    { new: true },
  );

  if (!updatedEvent) {
    const existingEvent = await Event.findById(eventId);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }
    if (existingEvent.dateTime <= now) {
      throw new AppError(
        'Cannot book tickets for an event whose date and time have already passed',
        400,
      );
    }
    throw new AppError(
      `Cannot book ${tickets} ticket(s): only ${existingEvent.seatsAvailable} seat(s) available`,
      400,
    );
  }

  const totalPrice = Number((updatedEvent.ticketPrice * tickets).toFixed(2));

  try {
    const booking = await Booking.create({
      user: userId,
      event: eventId,
      tickets,
      totalPrice,
      bookedAt: now,
      status: 'confirmed',
    });

    await booking.populate('event', POPULATED_EVENT_FIELDS);
    return booking.toJSON();
  } catch (error) {
    await Event.findByIdAndUpdate(eventId, {
      $inc: { seatsAvailable: tickets },
    });
    throw error;
  }
}

/**
 * Retrieves bookings belonging strictly to the authenticated user, with optional status filter, pagination, and summary counts.
 */
export async function getUserBookings(
  userId: string,
  { page, limit, status }: ListBookingsQuery = {},
) {
  const filter: FilterQuery<IBooking> = {
    user: userId,
    ...(status ? { status } : {}),
  };

  const summaryRows = await Booking.aggregate<{
    _id: 'confirmed' | 'cancelled';
    count: number;
    spend: number;
  }>([
    { $match: { user: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        spend: { $sum: '$totalPrice' },
      },
    },
  ]);

  const summary = {
    total: 0,
    confirmed: 0,
    cancelled: 0,
    totalConfirmedSpend: 0,
  };

  for (const row of summaryRows) {
    summary.total += row.count;
    if (row._id === 'confirmed') {
      summary.confirmed = row.count;
      summary.totalConfirmedSpend = Number(row.spend.toFixed(2));
    } else if (row._id === 'cancelled') {
      summary.cancelled = row.count;
    }
  }

  if (page !== undefined || limit !== undefined) {
    const currentPage = page ?? 1;
    const currentLimit = limit ?? 10;
    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('event', POPULATED_EVENT_FIELDS)
        .sort({ bookedAt: -1 })
        .skip((currentPage - 1) * currentLimit)
        .limit(currentLimit),
      Booking.countDocuments(filter),
    ]);

    return {
      items: bookings.map((booking) => booking.toJSON()),
      pagination: buildPaginationMeta(currentPage, currentLimit, total),
      summary,
    };
  }

  const bookings = await Booking.find(filter)
    .populate('event', POPULATED_EVENT_FIELDS)
    .sort({ bookedAt: -1 });

  return {
    items: bookings.map((booking) => booking.toJSON()),
    summary,
  };
}

/**
 * Cancels a confirmed booking owned by the user before the event starts and restores seats.
 */
export async function cancelUserBooking(userId: string, bookingId: string) {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (booking.user.toString() !== userId) {
    throw new AppError(
      'Forbidden: you are only authorized to cancel your own bookings',
      403,
    );
  }

  if (booking.status === 'cancelled') {
    throw new AppError('Booking has already been cancelled', 400);
  }

  const event = await Event.findById(booking.event);
  if (event && event.dateTime <= new Date()) {
    throw new AppError(
      'Cannot cancel a booking after the event has already started',
      400,
    );
  }

  const cancelledBooking = await Booking.findOneAndUpdate(
    { _id: bookingId, user: userId, status: 'confirmed' },
    { $set: { status: 'cancelled', cancelledAt: new Date() } },
    { new: true },
  );

  if (!cancelledBooking) {
    throw new AppError('Booking has already been cancelled', 400);
  }

  if (event) {
    await Event.findByIdAndUpdate(event._id, {
      $inc: { seatsAvailable: cancelledBooking.tickets },
    });
  }

  await cancelledBooking.populate('event', POPULATED_EVENT_FIELDS);
  return cancelledBooking.toJSON();
}
