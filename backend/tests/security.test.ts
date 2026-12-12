import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { errorHandler } from '../src/middlewares/errorHandler';
import { createRateLimiter } from '../src/middlewares/rateLimiter.middleware';

describe('Security Middlewares & Hardening', () => {
  const app = createApp();

  it('sets Helmet security headers and disables X-Powered-By', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/non-existent-route');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Route not found',
    });
  });

  it('rejects malformed JSON request bodies with 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "bad-json"');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Malformed JSON request body');
  });

  it('rejects oversized JSON payloads (> 16kb)', async () => {
    const largeString = 'a'.repeat(20 * 1024);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: largeString });

    expect(res.status).toBe(413);
  });

  it('enforces rate limiting (429) when request threshold is exceeded', async () => {
    const limitedApp = express();
    limitedApp.use(
      createRateLimiter({
        windowMs: 60_000,
        maxRequests: 2,
        skipInTest: false,
      }),
    );
    limitedApp.get('/ping', (_req, res) => {
      res.status(200).json({ ok: true });
    });
    limitedApp.use(errorHandler);

    const first = await request(limitedApp).get('/ping');
    const second = await request(limitedApp).get('/ping');
    const third = await request(limitedApp).get('/ping');

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(third.status).toBe(429);
    expect(third.body.success).toBe(false);
  });
});
