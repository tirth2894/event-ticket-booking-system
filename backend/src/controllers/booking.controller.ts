import { Request, Response } from 'express';
import { asyncHandler } from '../middlewares/asyncHandler';
import { AppError } from '../middlewares/errorHandler';
import { getRequiredParam } from '../middlewares/validate.middleware';
import {
  bookEventTickets,
  cancelUserBooking,
  getUserBookings,
} from '../services/booking.service';
import { ListBookingsQuery } from '../validators/booking.validator';

function requireUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication required', 401);
  }
  return req.user.id;
}

export const handleBookTickets = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const booking = await bookEventTickets(
      userId,
      getRequiredParam(req, 'id'),
      req.body.tickets,
    );
    res.status(201).json({
      success: true,
      data: booking,
    });
  },
);

export const handleGetMyBookings = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const query = (res.locals.query ?? {}) as ListBookingsQuery;
    const { items, pagination, summary } = await getUserBookings(userId, query);
    res.status(200).json({
      success: true,
      data: items,
      summary,
      ...(pagination ? { pagination } : {}),
    });
  },
);

export const handleCancelBooking = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const booking = await cancelUserBooking(
      userId,
      getRequiredParam(req, 'id'),
    );
    res.status(200).json({
      success: true,
      data: booking,
    });
  },
);
