import { Request, Response } from 'express';
import { asyncHandler } from '../middlewares/asyncHandler';
import { getRequiredParam } from '../middlewares/validate.middleware';
import {
  addSeatsToEvent,
  createEvent,
  deleteEvent,
  getAdminEventStats,
  getEventBookingsForAdmin,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
} from '../services/event.service';
import {
  ListEventsQuery,
  SearchEventsQuery,
} from '../validators/event.validator';

export const handleCreateEvent = asyncHandler(
  async (req: Request, res: Response) => {
    const event = await createEvent(req.body);
    res.status(201).json({
      success: true,
      data: event,
    });
  },
);

export const handleGetUpcomingEvents = asyncHandler(
  async (req: Request, res: Response) => {
    const query = (res.locals.query ?? {}) as ListEventsQuery;
    const includePast =
      query.includePast === 'true' && req.user?.role === 'admin';
    const { items, pagination } = await getUpcomingEvents(includePast, {
      page: query.page,
      limit: query.limit,
    });
    res.status(200).json({
      success: true,
      data: items,
      ...(pagination ? { pagination } : {}),
    });
  },
);

export const handleSearchEvents = asyncHandler(
  async (_req: Request, res: Response) => {
    const query = (res.locals.query ?? {}) as SearchEventsQuery;
    const { items, pagination } = await searchEvents(query);
    res.status(200).json({
      success: true,
      data: items,
      ...(pagination ? { pagination } : {}),
    });
  },
);

export const handleUpdateEvent = asyncHandler(
  async (req: Request, res: Response) => {
    const event = await updateEvent(getRequiredParam(req, 'id'), req.body);
    res.status(200).json({
      success: true,
      data: event,
    });
  },
);

export const handleDeleteEvent = asyncHandler(
  async (req: Request, res: Response) => {
    await deleteEvent(getRequiredParam(req, 'id'));
    res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
    });
  },
);

export const handleAddSeats = asyncHandler(
  async (req: Request, res: Response) => {
    const event = await addSeatsToEvent(
      getRequiredParam(req, 'id'),
      req.body.seats,
    );
    res.status(200).json({
      success: true,
      data: event,
    });
  },
);

export const handleGetAdminStats = asyncHandler(
  async (_req: Request, res: Response) => {
    const stats = await getAdminEventStats();
    res.status(200).json({
      success: true,
      data: stats,
    });
  },
);

export const handleGetEventBookings = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await getEventBookingsForAdmin(getRequiredParam(req, 'id'));
    res.status(200).json({
      success: true,
      data: result,
    });
  },
);
