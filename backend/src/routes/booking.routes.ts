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
import { paginationQuerySchema } from '../validators/pagination.validator';

const router = Router();

router.use(authenticate);

router.get('/me', validateQuery(paginationQuerySchema), handleGetMyBookings);
router.post('/:id/cancel', validateObjectId('id'), handleCancelBooking);

export const bookingRoutes = router;
