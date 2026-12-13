import cors from 'cors';
import express, { Express, Request, Response } from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { env } from './config/env';
import { AppError, errorHandler } from './middlewares/errorHandler';
import { createRateLimiter } from './middlewares/rateLimiter.middleware';
import { authRoutes } from './routes/auth.routes';
import { bookingRoutes } from './routes/booking.routes';
import { eventRoutes } from './routes/event.routes';

/**
 * Creates and configures the Express application instance.
 * Exported separately from server startup for isolated Supertest integration tests.
 */
export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '16kb' }));

  app.use(
    '/api',
    createRateLimiter({
      windowMs: 60 * 1000,
      maxRequests: 120,
      message: 'Too many API requests, please slow down',
    }),
  );

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: 'Event Ticket Booking API is running',
    });
  });

  app.get('/api/health/ready', (_req: Request, res: Response) => {
    const isDbReady = mongoose.connection.readyState === 1;
    res.status(isDbReady ? 200 : 503).json({
      success: isDbReady,
      message: isDbReady ? 'API and database are ready' : 'Database is not ready',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/bookings', bookingRoutes);

  app.use((_req: Request, _res: Response, next) => {
    next(new AppError('Route not found', 404));
  });

  app.use(errorHandler);

  return app;
}
