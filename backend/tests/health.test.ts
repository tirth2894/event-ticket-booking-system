import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('Health Check API', () => {
  const app = createApp();

  it('GET /api/health returns 200 and service status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: 'Event Ticket Booking API is running',
    });
  });
});
