import { AppError } from '../middlewares/errorHandler';
import { Booking } from '../models/Booking';
import { Event } from '../models/Event';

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

    return booking.toJSON();
  } catch (error) {
    await Event.findByIdAndUpdate(eventId, {
      $inc: { seatsAvailable: tickets },
    });
    throw error;
  }
}

/**
 * Retrieves all bookings belonging strictly to the authenticated user.
 */
export async function getUserBookings(userId: string) {
  const bookings = await Booking.find({ user: userId })
    .populate(
      'event',
      'eventCode name venue category dateTime ticketPrice seatsAvailable',
    )
    .sort({ bookedAt: -1 });

  return bookings.map((booking) => booking.toJSON());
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

  return cancelledBooking.toJSON();
}
