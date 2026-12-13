import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { AppError } from './errorHandler';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  maxEntries?: number;
  message?: string;
  skipInTest?: boolean;
}

/**
 * Creates an in-memory IP-based rate limiter middleware to protect against brute-force and abuse.
 */
export function createRateLimiter({
  windowMs,
  maxRequests,
  maxEntries = 10_000,
  message = 'Too many requests, please try again later',
  skipInTest = true,
}: RateLimiterOptions) {
  const store = new Map<string, RateLimitEntry>();

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt <= now) {
        store.delete(key);
      }
    }
  }, windowMs);

  // Do not keep Node process alive solely for cleanup timer
  cleanupTimer.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (skipInTest && env.nodeEnv === 'test') {
      return next();
    }

    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const existing = store.get(key);

    if (!existing || existing.resetAt <= now) {
      if (!existing && store.size >= maxEntries) {
        // Evict the oldest inserted key to prevent unbounded memory growth under IP floods
        const oldestKey = store.keys().next().value;
        if (oldestKey !== undefined) {
          store.delete(oldestKey);
        }
      }
      store.set(key, { count: 1, resetAt: now + windowMs });
      res.setHeader('RateLimit-Limit', String(maxRequests));
      res.setHeader('RateLimit-Remaining', String(Math.max(0, maxRequests - 1)));
      return next();
    }

    existing.count += 1;
    const remaining = Math.max(0, maxRequests - existing.count);
    res.setHeader('RateLimit-Limit', String(maxRequests));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader(
      'RateLimit-Reset',
      String(Math.ceil((existing.resetAt - now) / 1000)),
    );

    if (existing.count > maxRequests) {
      return next(new AppError(message, 429));
    }

    next();
  };
}
