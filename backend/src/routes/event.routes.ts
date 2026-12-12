import { Router } from 'express';
import { handleBookTickets } from '../controllers/booking.controller';
import {
  handleAddSeats,
  handleCreateEvent,
  handleDeleteEvent,
  handleGetAdminStats,
  handleGetEventBookings,
  handleGetUpcomingEvents,
  handleSearchEvents,
  handleUpdateEvent,
} from '../controllers/event.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import {
  validateBody,
  validateObjectId,
  validateQuery,
} from '../middlewares/validate.middleware';
import { bookTicketsSchema } from '../validators/booking.validator';
import {
  addSeatsSchema,
  createEventSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(listEventsQuerySchema), handleGetUpcomingEvents);
router.get(
  '/search',
  validateQuery(searchEventsQuerySchema),
  handleSearchEvents,
);
router.get('/stats', authorize('admin'), handleGetAdminStats);
router.get(
  '/:id/bookings',
  authorize('admin'),
  validateObjectId('id'),
  handleGetEventBookings,
);

router.post(
  '/',
  authorize('admin'),
  validateBody(createEventSchema),
  handleCreateEvent,
);

router.put(
  '/:id',
  authorize('admin'),
  validateObjectId('id'),
  validateBody(updateEventSchema),
  handleUpdateEvent,
);

router.delete(
  '/:id',
  authorize('admin'),
  validateObjectId('id'),
  handleDeleteEvent,
);

router.post(
  '/:id/add-seats',
  authorize('admin'),
  validateObjectId('id'),
  validateBody(addSeatsSchema),
  handleAddSeats,
);

router.post(
  '/:id/book',
  validateObjectId('id'),
  validateBody(bookTicketsSchema),
  handleBookTickets,
);

export const eventRoutes = router;
