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

describe('Bookings API (/api/events/:id/book & /api/bookings)', () => {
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

  async function setupActors() {
    const admin = await registerUser(app, { role: 'admin', name: 'Admin' });
    const alice = await registerUser(app, { role: 'user', name: 'Alice' });
    const bob = await registerUser(app, { role: 'user', name: 'Bob' });

    return {
      adminToken: admin.token as string,
      aliceToken: alice.token as string,
      bobToken: bob.token as string,
      aliceId: alice.user ? getEntityId(alice.user) : '',
    };
  }

  async function getEventByCode(userToken: string, eventCode: string) {
    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    return (listRes.body?.data as Record<string, unknown>[] | undefined)?.find(
      (evt) => evt.eventCode === eventCode,
    );
  }

  describe('Authentication Guards', () => {
    it('rejects unauthenticated requests to booking endpoints with 401', async () => {
      const responses = await Promise.all([
        request(app)
          .post('/api/events/507f1f77bcf86cd799439011/book')
          .send({ tickets: 1 }),
        request(app).get('/api/bookings/me'),
        request(app).post('/api/bookings/507f1f77bcf86cd799439011/cancel'),
      ]);

      for (const res of responses) {
        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
      }
    });
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, reduces seatsAvailable, and records booking details including totalPrice', async () => {
      const { adminToken, aliceToken } = await setupActors();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'BOOK-001',
        ticketPrice: 75,
        seatsAvailable: 20,
      });
      const eventId = getEntityId(event!);

      const bookRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.success).toBe(true);

      const booking = bookRes.body.data;
      expect(getEntityId(booking)).toBeTruthy();
      expect(booking.tickets).toBe(3);
      expect(booking.totalPrice).toBe(225);
      expect(booking.status).toBe('confirmed');
      expect(booking.bookedAt ?? booking.createdAt).toBeTruthy();
      expect(booking.user).toBeTruthy();
      expect(booking.event).toBeTruthy();

      const updatedEvent = await getEventByCode(aliceToken, 'BOOK-001');
      expect(updatedEvent?.seatsAvailable).toBe(17);
    });

    it('preserves totalPrice calculated at booking time even if ticketPrice changes later', async () => {
      const { adminToken, aliceToken } = await setupActors();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'PRICE-SNAP',
        ticketPrice: 50,
        seatsAvailable: 10,
      });
      const eventId = getEntityId(event!);

      await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 120 });

      const myBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(myBookingsRes.status).toBe(200);
      expect(myBookingsRes.body.data[0].totalPrice).toBe(100);
    });

    it('rejects invalid ticket counts (0, negative, non-integer, missing) without changing seatsAvailable', async () => {
      const { adminToken, aliceToken } = await setupActors();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'VAL-TICKETS',
        seatsAvailable: 15,
      });
      const eventId = getEntityId(event!);

      const invalidPayloads = [
        { tickets: 0 },
        { tickets: -2 },
        { tickets: 1.5 },
        { tickets: 'two' },
        {},
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send(payload);

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      }

      const unchangedEvent = await getEventByCode(aliceToken, 'VAL-TICKETS');
      expect(unchangedEvent?.seatsAvailable).toBe(15);
    });

    it('rejects booking more tickets than seatsAvailable and when sold out', async () => {
      const { adminToken, aliceToken } = await setupActors();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'CAP-LIMIT',
        seatsAvailable: 4,
      });
      const eventId = getEntityId(event!);

      const overLimitRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 5 });

      expect([400, 409]).toContain(overLimitRes.status);
      expect(overLimitRes.body.success).toBe(false);

      const unchangedEvent = await getEventByCode(aliceToken, 'CAP-LIMIT');
      expect(unchangedEvent?.seatsAvailable).toBe(4);

      // Book all 4 remaining seats
      const exactRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      expect(exactRes.status).toBe(201);

      // Now sold out
      const soldOutRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });
      expect([400, 409]).toContain(soldOutRes.status);
      expect(soldOutRes.body.success).toBe(false);
    });

    it('rejects booking an event whose date and time have already passed', async () => {
      const { adminToken, aliceToken } = await setupActors();

      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(Date.now() - 48 * 60 * 60 * 1000));
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'PAST-BOOK',
        dateTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        seatsAvailable: 10,
      });
      vi.useRealTimers();

      const eventId = getEntityId(event!);

      const res = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('returns 404 when booking a non-existent event', async () => {
      const { aliceToken } = await setupActors();

      const res = await request(app)
        .post('/api/events/507f1f77bcf86cd799439011/book')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('prevents overbooking when concurrent requests compete for the last seats', async () => {
      const { adminToken, aliceToken, bobToken } = await setupActors();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'RACE-001',
        seatsAvailable: 5,
      });
      const eventId = getEntityId(event!);

      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: 3 }),
        request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${bobToken}`)
          .send({ tickets: 3 }),
      ]);

      const statuses = [resA.status, resB.status].sort();
      expect(statuses[0]).toBe(201);
      expect([400, 409]).toContain(statuses[1]);

      const finalEvent = await getEventByCode(aliceToken, 'RACE-001');
      expect(finalEvent?.seatsAvailable).toBe(2);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings', async () => {
      const { adminToken, aliceToken, bobToken } = await setupActors();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'ME-001',
        ticketPrice: 40,
        seatsAvailable: 20,
      });
      const eventId = getEntityId(event!);

      await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 4 });

      const aliceBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceBookings.status).toBe(200);
      expect(aliceBookings.body.success).toBe(true);
      expect(aliceBookings.body.data).toHaveLength(1);
      expect(aliceBookings.body.data[0].tickets).toBe(2);
      expect(aliceBookings.body.data[0].totalPrice).toBe(80);
      expect(aliceBookings.body.data[0].status).toBe('confirmed');
    });

    it('paginates user bookings when page and limit are provided', async () => {
      const { adminToken, aliceToken } = await setupActors();

      for (let i = 1; i <= 3; i += 1) {
        const { event } = await createEventAsAdmin(app, adminToken, {
          eventCode: `BPG-${i}`,
          seatsAvailable: 10,
        });
        await request(app)
          .post(`/api/events/${getEntityId(event!)}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: 1 });
      }

      const page1 = await request(app)
        .get('/api/bookings/me?page=1&limit=2')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(page1.status).toBe(200);
      expect(page1.body.data).toHaveLength(2);
      expect(page1.body.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 3,
        totalPages: 2,
      });

      const page2 = await request(app)
        .get('/api/bookings/me?page=2&limit=2')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(page2.status).toBe(200);
      expect(page2.body.data).toHaveLength(1);
    });

    it('filters user bookings by status and returns accurate summary counts', async () => {
      const { adminToken, aliceToken } = await setupActors();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'STAT-BKG',
        ticketPrice: 50,
        seatsAvailable: 20,
      });
      const eventId = getEntityId(event!);

      await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      const cancelTarget = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });
      await request(app)
        .post(`/api/bookings/${getEntityId(cancelTarget.body.data)}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      const confirmedRes = await request(app)
        .get('/api/bookings/me?status=confirmed')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(confirmedRes.status).toBe(200);
      expect(confirmedRes.body.data).toHaveLength(1);
      expect(confirmedRes.body.data[0].status).toBe('confirmed');
      expect(confirmedRes.body.summary).toEqual({
        total: 2,
        confirmed: 1,
        cancelled: 1,
        totalConfirmedSpend: 100,
      });

      const cancelledRes = await request(app)
        .get('/api/bookings/me?status=cancelled')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(cancelledRes.status).toBe(200);
      expect(cancelledRes.body.data).toHaveLength(1);
      expect(cancelledRes.body.data[0].status).toBe('cancelled');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('allows booking owner to cancel before event starts and restores seatsAvailable', async () => {
      const { adminToken, aliceToken } = await setupActors();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'CANC-001',
        dateTime: futureDate(5),
        seatsAvailable: 10,
      });
      const eventId = getEntityId(event!);

      const bookRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });
      const bookingId = getEntityId(bookRes.body.data);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.success).toBe(true);
      expect(cancelRes.body.data.status).toBe('cancelled');

      const restoredEvent = await getEventByCode(aliceToken, 'CANC-001');
      expect(restoredEvent?.seatsAvailable).toBe(10);
    });

    it('forbids another user from cancelling someone else booking', async () => {
      const { adminToken, aliceToken, bobToken } = await setupActors();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'CANC-OWN',
        seatsAvailable: 10,
      });
      const eventId = getEntityId(event!);

      const bookRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = getEntityId(bookRes.body.data);

      const bobCancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);

      expect(bobCancelRes.status).toBe(403);
      expect(bobCancelRes.body.success).toBe(false);

      const unchangedEvent = await getEventByCode(aliceToken, 'CANC-OWN');
      expect(unchangedEvent?.seatsAvailable).toBe(8);
    });

    it('rejects cancelling the same booking twice and does not double-restore seats', async () => {
      const { adminToken, aliceToken } = await setupActors();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'CANC-TWICE',
        seatsAvailable: 10,
      });
      const eventId = getEntityId(event!);

      const bookRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      const bookingId = getEntityId(bookRes.body.data);

      const firstCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(firstCancel.status).toBe(200);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect([400, 409]).toContain(secondCancel.status);
      expect(secondCancel.body.success).toBe(false);

      const eventAfter = await getEventByCode(aliceToken, 'CANC-TWICE');
      expect(eventAfter?.seatsAvailable).toBe(10);
    });

    it('rejects cancelling a booking after the event has already started', async () => {
      const { adminToken, aliceToken } = await setupActors();
      const soonDate = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      const { event } = await createEventAsAdmin(app, adminToken, {
        eventCode: 'CANC-LATE',
        dateTime: soonDate,
        seatsAvailable: 10,
      });
      const eventId = getEntityId(event!);

      const bookRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = getEntityId(bookRes.body.data);

      // Advance clock past event start time
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(Date.now() + 30 * 60 * 1000));

      const lateCancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(lateCancelRes.status).toBe(400);
      expect(lateCancelRes.body.success).toBe(false);
    });

    it('returns 404 when cancelling a non-existent booking', async () => {
      const { aliceToken } = await setupActors();

      const res = await request(app)
        .post('/api/bookings/507f1f77bcf86cd799439011/cancel')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('returns 400 for malformed ObjectId parameters on book and cancel', async () => {
      const { aliceToken } = await setupActors();

      const bookRes = await request(app)
        .post('/api/events/invalid-id/book')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });
      expect(bookRes.status).toBe(400);

      const cancelRes = await request(app)
        .post('/api/bookings/invalid-id/cancel')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(cancelRes.status).toBe(400);
    });
  });
});
