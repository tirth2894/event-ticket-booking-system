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

  it('caps tracked rate-limit keys via maxEntries and isolates proxied IPs', async () => {
    const cappedApp = express();
    cappedApp.set('trust proxy', 1);
    cappedApp.use(
      createRateLimiter({
        windowMs: 60_000,
        maxRequests: 1,
        maxEntries: 2,
        skipInTest: false,
      }),
    );
    cappedApp.get('/ping', (_req, res) => {
      res.status(200).json({ ok: true });
    });
    cappedApp.use(errorHandler);

    // Three distinct client IPs evict the oldest entry once maxEntries=2 is exceeded
    const ip1 = await request(cappedApp).get('/ping').set('X-Forwarded-For', '203.0.113.1');
    const ip2 = await request(cappedApp).get('/ping').set('X-Forwarded-For', '203.0.113.2');
    const ip3 = await request(cappedApp).get('/ping').set('X-Forwarded-For', '203.0.113.3');
    const ip1AfterEviction = await request(cappedApp)
      .get('/ping')
      .set('X-Forwarded-For', '203.0.113.1');

    expect(ip1.status).toBe(200);
    expect(ip2.status).toBe(200);
    expect(ip3.status).toBe(200);
    expect(ip1AfterEviction.status).toBe(200);
  });

  it('GET /api/health/ready returns 503 when database is disconnected', async () => {
    const res = await request(app).get('/api/health/ready');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      success: false,
      message: 'Database is not ready',
    });
  });
});
