import { Router } from 'express';
import {
  handleCancelBooking,
  handleGetMyBookings,
} from '../controllers/booking.controller';
import { authenticate } from '../middlewares/auth.middleware';
import {
  validateObjectId,
  validateQuery,
} from '../middlewares/validate.middleware';
import { listBookingsQuerySchema } from '../validators/booking.validator';

const router = Router();

router.use(authenticate);

router.get('/me', validateQuery(listBookingsQuerySchema), handleGetMyBookings);
router.post('/:id/cancel', validateObjectId('id'), handleCancelBooking);

export const bookingRoutes = router;
