import request from 'supertest';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { createApp } from '../src/app';
import {
  clearTestDatabase,
  createEventAsAdmin,
  futureDate,
  getEntityId,
  registerUser,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers/testSetup';

describe('Events API (/api/events)', () => {
  const app = createApp();

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterEach(async () => {
    vi.useRealTimers();
    await clearTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  async function setupAdminAndUser() {
    const admin = await registerUser(app, { role: 'admin', name: 'Admin' });
    const regularUser = await registerUser(app, { role: 'user', name: 'User' });
    return {
      adminToken: admin.token as string,
      userToken: regularUser.token as string,
    };
  }

  describe('Authentication & Authorization Guards', () => {
    it('rejects unauthenticated requests to event endpoints with 401', async () => {
      const endpoints = [
        request(app).get('/api/events'),
        request(app).get('/api/events/search?name=rock'),
        request(app).post('/api/events').send({}),
        request(app).put('/api/events/507f1f77bcf86cd799439011').send({}),
        request(app).delete('/api/events/507f1f77bcf86cd799439011'),
        request(app).post('/api/events/507f1f77bcf86cd799439011/add-seats').send({ seats: 10 }),
      ];

      const responses = await Promise.all(endpoints);
      for (const res of responses) {
        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
      }
    });

    it('rejects requests with an invalid JWT token', async () => {
      const response = await request(app)
        .get('/api/events')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('forbids non-admin users from creating, updating, deleting events, or adding seats', async () => {
      const { adminToken, userToken } = await setupAdminAndUser();
      const { event } = await createEventAsAdmin(app, adminToken);
      const eventId = getEntityId(event!);

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'USR-001',
          name: 'Unauthorized Event',
          venue: 'Hall A',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 40,
          seatsAvailable: 50,
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked Name' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);

      const addSeatsRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 20 });
      expect(addSeatsRes.status).toBe(403);
    });
  });

  describe('POST /api/events (Admin)', () => {
    it('creates a new event with all required fields and unique ID', async () => {
      const { adminToken } = await setupAdminAndUser();
      const eventDate = futureDate(14);

      const { response, payload } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'CON-2026',
        name: 'Rock Night Live',
        venue: 'Madison Square Garden',
        city: 'New York',
        state: 'NY',
        country: 'USA',
        category: 'concert',
        dateTime: eventDate,
        ticketPrice: 120,
        seatsAvailable: 250,
      });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        eventCode: payload.eventCode,
        name: payload.name,
        venue: payload.venue,
        city: payload.city,
        state: payload.state,
        country: payload.country,
        category: payload.category,
        ticketPrice: payload.ticketPrice,
        seatsAvailable: payload.seatsAvailable,
      });
      expect(getEntityId(response.body.data)).toBeTruthy();
      expect(new Date(response.body.data.dateTime).toISOString()).toBe(eventDate);
    });

    it('rejects creating an event with a duplicate eventCode', async () => {
      const { adminToken } = await setupAdminAndUser();

      await createEventAsAdmin(app, adminToken, { eventCode: 'DUP-100' });
      const { response } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'DUP-100',
        name: 'Another Event',
      });

      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeTruthy();
    });

    it('rejects creating an event with invalid price, non-integer/negative seats, or missing fields', async () => {
      const { adminToken } = await setupAdminAndUser();

      const negativePriceRes = await createEventAsAdmin(app, adminToken, {
        eventCode: 'BAD-PRICE',
        ticketPrice: -10,
      });
      expect(negativePriceRes.response.status).toBe(400);

      const negativeSeatsRes = await createEventAsAdmin(app, adminToken, {
        eventCode: 'BAD-SEATS-NEG',
        seatsAvailable: -5,
      });
      expect(negativeSeatsRes.response.status).toBe(400);

      const floatSeatsRes = await createEventAsAdmin(app, adminToken, {
        eventCode: 'BAD-SEATS-FLT',
        seatsAvailable: 12.5,
      });
      expect(floatSeatsRes.response.status).toBe(400);

      const missingFieldsRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Incomplete Event' });
      expect(missingFieldsRes.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('returns all upcoming events and excludes past events', async () => {
      const { adminToken, userToken } = await setupAdminAndUser();

      // Create a past event by moving system clock back temporarily
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(Date.now() - 48 * 60 * 60 * 1000));
      await createEventAsAdmin(app, adminToken, {
        eventCode: 'PAST-001',
        name: 'Yesterday Concert',
        dateTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      vi.useRealTimers();

      await createEventAsAdmin(app, adminToken, {
        eventCode: 'FUT-001',
        name: 'Upcoming Tech Summit',
        category: 'conference',
        dateTime: futureDate(5),
      });
      await createEventAsAdmin(app, adminToken, {
        eventCode: 'FUT-002',
        name: 'Championship Finals',
        category: 'sports',
        dateTime: futureDate(12),
      });

      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data).toHaveLength(2);

      const codes = response.body.data.map(
        (evt: Record<string, unknown>) => evt.eventCode,
      );
      expect(codes).toContain('FUT-001');
      expect(codes).toContain('FUT-002');
      expect(codes).not.toContain('PAST-001');

      // Regular users cannot bypass upcoming-only filter with includePast=true
      const userIncludePastRes = await request(app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${userToken}`);
      expect(userIncludePastRes.status).toBe(200);
      expect(userIncludePastRes.body.data).toHaveLength(2);

      // Admins can view all events (including past) with includePast=true
      const adminIncludePastRes = await request(app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminIncludePastRes.status).toBe(200);
      expect(adminIncludePastRes.body.data).toHaveLength(3);
    });

    it('paginates upcoming events when page and limit are provided', async () => {
      const { adminToken, userToken } = await setupAdminAndUser();

      for (let i = 1; i <= 5; i += 1) {
        await createEventAsAdmin(app, adminToken, {
          eventCode: `PG-${i}`,
          name: `Event ${i}`,
          dateTime: futureDate(i),
        });
      }

      const page1 = await request(app)
        .get('/api/events?page=1&limit=2')
        .set('Authorization', `Bearer ${userToken}`);
      expect(page1.status).toBe(200);
      expect(page1.body.data).toHaveLength(2);
      expect(page1.body.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 5,
        totalPages: 3,
      });

      const page3 = await request(app)
        .get('/api/events?page=3&limit=2')
        .set('Authorization', `Bearer ${userToken}`);
      expect(page3.status).toBe(200);
      expect(page3.body.data).toHaveLength(1);
      expect(page3.body.pagination.page).toBe(3);

      const invalidPage = await request(app)
        .get('/api/events?page=0&limit=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(invalidPage.status).toBe(400);
    });
  });

  describe('GET /api/events/search', () => {
    it('filters events by name, venue, category, date range, price range, and combined criteria', async () => {
      const { adminToken, userToken } = await setupAdminAndUser();

      await createEventAsAdmin(app, adminToken, {
        eventCode: 'SRCH-1',
        name: 'Jazz Under The Stars',
        venue: 'Blue Note Club',
        city: 'Austin',
        state: 'TX',
        country: 'USA',
        category: 'concert',
        dateTime: futureDate(3),
        ticketPrice: 45,
      });
      await createEventAsAdmin(app, adminToken, {
        eventCode: 'SRCH-2',
        name: 'TypeScript Global Conf',
        venue: 'Moscone Center',
        city: 'San Francisco',
        state: 'CA',
        country: 'USA',
        category: 'conference',
        dateTime: futureDate(15),
        ticketPrice: 250,
      });
      await createEventAsAdmin(app, adminToken, {
        eventCode: 'SRCH-3',
        name: 'Hamlet Classic Theatre',
        venue: 'Royal Theatre',
        city: 'London',
        state: 'England',
        country: 'UK',
        category: 'theatre',
        dateTime: futureDate(25),
        ticketPrice: 80,
      });

      // Filter by name (partial, case-insensitive)
      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.data).toHaveLength(1);
      expect(byName.body.data[0].eventCode).toBe('SRCH-1');

      // Filter by venue
      const byVenue = await request(app)
        .get('/api/events/search?venue=moscone')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.data).toHaveLength(1);
      expect(byVenue.body.data[0].eventCode).toBe('SRCH-2');

      // Filter by city, state, country
      const byCity = await request(app)
        .get('/api/events/search?city=austin')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCity.status).toBe(200);
      expect(byCity.body.data).toHaveLength(1);
      expect(byCity.body.data[0].eventCode).toBe('SRCH-1');

      const byCountry = await request(app)
        .get('/api/events/search?country=UK')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCountry.status).toBe(200);
      expect(byCountry.body.data).toHaveLength(1);
      expect(byCountry.body.data[0].eventCode).toBe('SRCH-3');

      // Filter by category
      const byCategory = await request(app)
        .get('/api/events/search?category=theatre')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.data).toHaveLength(1);
      expect(byCategory.body.data[0].eventCode).toBe('SRCH-3');

      // Filter by price range
      const byPrice = await request(app)
        .get('/api/events/search?minPrice=40&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.data).toHaveLength(2);

      // Filter by date range
      const start = futureDate(10);
      const end = futureDate(20);
      const byDate = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body.data).toHaveLength(1);
      expect(byDate.body.data[0].eventCode).toBe('SRCH-2');

      // Combined query with no match
      const noMatch = await request(app)
        .get('/api/events/search?category=sports&maxPrice=20')
        .set('Authorization', `Bearer ${userToken}`);
      expect(noMatch.status).toBe(200);
      expect(noMatch.body.data).toEqual([]);

      // Regex metacharacters in search should be safely escaped (no 500 / ReDoS)
      const regexSafe = await request(app)
        .get(
          `/api/events/search?name=${encodeURIComponent('.*[a-z]+(((')}`,
        )
        .set('Authorization', `Bearer ${userToken}`);
      expect(regexSafe.status).toBe(200);
      expect(regexSafe.body.data).toEqual([]);

      // Empty optional search query parameters should be ignored rather than rejected or coerced to 0
      const emptyQueryParams = await request(app)
        .get('/api/events/search?name=&category=&minPrice=&maxPrice=&startDate=&endDate=')
        .set('Authorization', `Bearer ${userToken}`);
      expect(emptyQueryParams.status).toBe(200);
      expect(emptyQueryParams.body.data).toHaveLength(3);

      // Inverted price range short-circuits cleanly to an empty result
      const invertedPrice = await request(app)
        .get('/api/events/search?minPrice=500&maxPrice=10')
        .set('Authorization', `Bearer ${userToken}`);
      expect(invertedPrice.status).toBe(200);
      expect(invertedPrice.body.data).toEqual([]);

      // Readiness probe returns 200 when MongoDB connection is active
      const readyRes = await request(app).get('/api/health/ready');
      expect(readyRes.status).toBe(200);
      expect(readyRes.body).toEqual({
        success: true,
        message: 'API and database are ready',
      });
    });
  });

  describe('PUT /api/events/:id (Admin)', () => {
    it('updates event details and allows keeping the same eventCode', async () => {
      const { adminToken } = await setupAdminAndUser();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'UPD-101',
        name: 'Original Name',
        ticketPrice: 60,
      });
      const eventId = getEntityId(event!);

      const response = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-101',
          name: 'Updated Name',
          city: 'Chicago',
          state: 'IL',
          country: 'USA',
          ticketPrice: 75,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        eventCode: 'UPD-101',
        name: 'Updated Name',
        city: 'Chicago',
        state: 'IL',
        country: 'USA',
        ticketPrice: 75,
      });
    });

    it('rejects updating an eventCode to one already used by another event', async () => {
      const { adminToken } = await setupAdminAndUser();
      await createEventAsAdmin(app, adminToken, { eventCode: 'CODE-A' });
      const { event: eventB } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'CODE-B',
      });
      const eventBId = getEntityId(eventB!);

      const response = await request(app)
        .put(`/api/events/${eventBId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'CODE-A' });

      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
    });

    it('returns 404 when updating a non-existent event', async () => {
      const { adminToken } = await setupAdminAndUser();

      const response = await request(app)
        .put('/api/events/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Ghost Event' });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('returns 400 for malformed ObjectId parameters', async () => {
      const { adminToken } = await setupAdminAndUser();

      const response = await request(app)
        .put('/api/events/not-a-valid-object-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Invalid ID' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/events/:id (Admin)', () => {
    it('deletes an existing event and excludes it from subsequent listings', async () => {
      const { adminToken, userToken } = await setupAdminAndUser();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'DEL-101',
      });
      const eventId = getEntityId(event!);

      const deleteRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.success).toBe(true);

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body.data).toEqual([]);
    });

    it('returns 404 when deleting a non-existent event', async () => {
      const { adminToken } = await setupAdminAndUser();

      const response = await request(app)
        .delete('/api/events/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('rejects deleting an event that has active confirmed bookings and allows deletion after cancellation', async () => {
      const { adminToken, userToken } = await setupAdminAndUser();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'DEL-GUARD',
        seatsAvailable: 20,
      });
      const eventId = getEntityId(event!);

      const bookRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = getEntityId(bookRes.body.data);

      const blockedDeleteRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(blockedDeleteRes.status).toBe(409);
      expect(blockedDeleteRes.body.success).toBe(false);

      await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      const allowedDeleteRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(allowedDeleteRes.status).toBe(200);
      expect(allowedDeleteRes.body.success).toBe(true);
    });
  });

  describe('GET /api/events/stats & GET /api/events/:id/bookings (Admin)', () => {
    it('forbids non-admin users from accessing admin sales analytics', async () => {
      const { adminToken, userToken } = await setupAdminAndUser();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'STAT-AUTH',
      });
      const eventId = getEntityId(event!);

      const statsRes = await request(app)
        .get('/api/events/stats')
        .set('Authorization', `Bearer ${userToken}`);
      expect(statsRes.status).toBe(403);

      const eventBookingsRes = await request(app)
        .get(`/api/events/${eventId}/bookings`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventBookingsRes.status).toBe(403);
    });

    it('aggregates revenue and per-event sales excluding cancelled bookings', async () => {
      const { adminToken, userToken } = await setupAdminAndUser();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'STAT-01',
        ticketPrice: 80,
        seatsAvailable: 50,
      });
      const eventId = getEntityId(event!);

      await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      const toCancel = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/bookings/${getEntityId(toCancel.body.data)}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      const statsRes = await request(app)
        .get('/api/events/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(statsRes.status).toBe(200);
      expect(statsRes.body.data.totals.totalTicketsSold).toBe(3);
      expect(statsRes.body.data.totals.totalRevenue).toBe(240);
      expect(statsRes.body.data.perEvent[eventId]).toEqual({
        ticketsSold: 3,
        bookingsCount: 1,
        totalRevenue: 240,
      });

      const eventBookingsRes = await request(app)
        .get(`/api/events/${eventId}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(eventBookingsRes.status).toBe(200);
      expect(eventBookingsRes.body.data.summary).toEqual({
        ticketsSold: 3,
        confirmedBookingsCount: 1,
        cancelledBookingsCount: 1,
        totalRevenue: 240,
      });
      expect(eventBookingsRes.body.data.bookings).toHaveLength(2);
    });
  });

  describe('POST /api/events/:id/add-seats (Admin)', () => {
    it('adds seats to an existing event', async () => {
      const { adminToken } = await setupAdminAndUser();
      const { event } = await createEventAsAdmin(app, adminToken, {
        seatsAvailable: 30,
      });
      const eventId = getEntityId(event!);

      const response = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.seatsAvailable).toBe(80);
    });

    it('rejects invalid seat counts (zero, negative, non-integer) without modifying seatsAvailable', async () => {
      const { adminToken, userToken } = await setupAdminAndUser();
      const { event } = await createEventAsAdmin(app, adminToken, {
        seatsAvailable: 25,
      });
      const eventId = getEntityId(event!);

      for (const invalidBody of [{ seats: 0 }, { seats: -10 }, { seats: 2.5 }, {}]) {
        const res = await request(app)
          .post(`/api/events/${eventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidBody);

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      }

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.body.data[0].seatsAvailable).toBe(25);
    });
  });
});
