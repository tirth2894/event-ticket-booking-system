import { Express } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../../src/config/db';
import { User } from '../../src/models/User';

let mongoServer: MongoMemoryServer | null = null;

export interface TestUserCredentials {
  name: string;
  email: string;
  phone?: string;
  city?: string;
  country?: string;
  password: string;
  role?: 'user' | 'admin';
}

export interface TestEventInput {
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  state: string;
  country: string;
  category: 'concert' | 'conference' | 'sports' | 'theatre';
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

/**
 * Starts an isolated in-memory MongoDB instance and connects Mongoose.
 */
export async function setupTestDatabase(): Promise<void> {
  mongoServer = await MongoMemoryServer.create();
  await connectDatabase(mongoServer.getUri());
}

/**
 * Clears all collections between test cases to guarantee test isolation.
 */
export async function clearTestDatabase(): Promise<void> {
  const { collections } = mongoose.connection;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({})),
  );
}

/**
 * Disconnects Mongoose and stops the in-memory MongoDB instance.
 */
export async function teardownTestDatabase(): Promise<void> {
  await disconnectDatabase();
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
}

/**
 * Extracts entity ID regardless of whether the API serializes `id` or `_id`.
 */
export function getEntityId(entity: Record<string, unknown>): string {
  const id = entity?.id ?? entity?._id;
  if (typeof id !== 'string') {
    throw new Error(`Expected entity to have string id/_id, got: ${JSON.stringify(entity)}`);
  }
  return id;
}

/**
 * Returns an ISO 8601 timestamp in the future relative to current time.
 */
export function futureDate(daysFromNow = 7): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Returns an ISO 8601 timestamp in the past relative to current time.
 */
export function pastDate(daysAgo = 7): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Registers a user via the Auth API (or seeds an admin directly and logs in via API)
 * and returns the response, token, and user payload.
 */
export async function registerUser(
  app: Express,
  overrides: Partial<TestUserCredentials> = {},
) {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const credentials: TestUserCredentials = {
    name: overrides.name ?? 'Test User',
    email: overrides.email ?? `user-${suffix}@example.com`,
    password: overrides.password ?? 'Password123!',
    ...(overrides.phone !== undefined ? { phone: overrides.phone } : {}),
    ...(overrides.city !== undefined ? { city: overrides.city } : {}),
    ...(overrides.country !== undefined ? { country: overrides.country } : {}),
  };

  if (overrides.role === 'admin') {
    await User.create({
      name: credentials.name,
      email: credentials.email,
      password: credentials.password,
      role: 'admin',
    });

    const response = await request(app).post('/api/auth/login').send({
      email: credentials.email,
      password: credentials.password,
    });

    return {
      response,
      credentials: { ...credentials, role: 'admin' as const },
      token: response.body?.data?.token as string | undefined,
      user: response.body?.data?.user as Record<string, unknown> | undefined,
    };
  }

  const response = await request(app)
    .post('/api/auth/register')
    .send(credentials);

  return {
    response,
    credentials,
    token: response.body?.data?.token as string | undefined,
    user: response.body?.data?.user as Record<string, unknown> | undefined,
  };
}

/**
 * Creates an event via the Events API using an admin bearer token.
 */
export async function createEventAsAdmin(
  app: Express,
  adminToken: string,
  overrides: Partial<TestEventInput> = {},
) {
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  const payload: TestEventInput = {
    eventCode: overrides.eventCode ?? `EVT-${suffix}`,
    name: overrides.name ?? 'Summer Music Festival',
    venue: overrides.venue ?? 'Grand Arena',
    city: overrides.city ?? 'New York',
    state: overrides.state ?? 'NY',
    country: overrides.country ?? 'USA',
    category: overrides.category ?? 'concert',
    dateTime: overrides.dateTime ?? futureDate(10),
    ticketPrice: overrides.ticketPrice ?? 50,
    seatsAvailable: overrides.seatsAvailable ?? 100,
  };

  const response = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(payload);

  return {
    response,
    payload,
    event: response.body?.data as Record<string, unknown> | undefined,
  };
}
