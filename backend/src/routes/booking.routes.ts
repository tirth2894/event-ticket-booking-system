import { Router } from 'express';
import {
  handleCancelBooking,
  handleGetMyBookings,
} from '../controllers/booking.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validateObjectId } from '../middlewares/validate.middleware';

const router = Router();

router.use(authenticate);

router.get('/me', handleGetMyBookings);
router.post('/:id/cancel', validateObjectId('id'), handleCancelBooking);

export const bookingRoutes = router;
