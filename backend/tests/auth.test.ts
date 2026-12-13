import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import {
  clearTestDatabase,
  registerUser,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers/testSetup';

describe('Auth API (/api/auth)', () => {
  const app = createApp();

  beforeAll(async () => {
    await setupTestDatabase();
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new standard user and returns a JWT token without exposing password', async () => {
      const { response, credentials } = await registerUser(app, {
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'SecurePassword123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toEqual(expect.any(String));
      expect(response.body.data.user).toMatchObject({
        name: credentials.name,
        email: credentials.email,
        role: 'user',
      });
      expect(response.body.data.user.password).toBeUndefined();
      expect(
        response.body.data.user.id ?? response.body.data.user._id,
      ).toBeDefined();
    });

    it('rejects privilege escalation when role is specified as admin during public registration', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Attacker User',
        email: 'attacker@example.com',
        password: 'AdminPassword123!',
        role: 'admin',
      });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('rejects NoSQL operator injection payloads and unexpected fields on registration', async () => {
      const nosqlRes = await request(app).post('/api/auth/register').send({
        name: 'Inject',
        email: { $ne: null },
        password: 'Password123!',
      });
      expect(nosqlRes.status).toBe(400);
      expect(nosqlRes.body.success).toBe(false);

      const extraFieldRes = await request(app).post('/api/auth/register').send({
        name: 'Extra',
        email: 'extra@example.com',
        password: 'Password123!',
        isVerified: true,
      });
      expect(extraFieldRes.status).toBe(400);
      expect(extraFieldRes.body.success).toBe(false);
    });

    it('rejects registration with a duplicate email address', async () => {
      await registerUser(app, { email: 'duplicate@example.com' });

      const { response } = await registerUser(app, {
        email: 'duplicate@example.com',
      });

      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeTruthy();
    });

    it('rejects registration with invalid email format', async () => {
      const { response } = await registerUser(app, {
        email: 'not-an-email',
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('rejects registration when required fields are missing', async () => {
      const response = await request(app).post('/api/auth/register').send({
        email: 'missingname@example.com',
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('rejects registration when password is too short', async () => {
      const { response } = await registerUser(app, {
        password: '123',
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('persists phone, city, and country profile details on register and login', async () => {
      const { response, credentials } = await registerUser(app, {
        name: 'Priya Nair',
        email: 'priya@example.com',
        phone: '+91 98765 43210',
        city: 'Mumbai',
        country: 'India',
        password: 'SecurePassword123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.data.user).toMatchObject({
        name: 'Priya Nair',
        email: 'priya@example.com',
        phone: '+91 98765 43210',
        city: 'Mumbai',
        country: 'India',
      });

      const loginRes = await request(app).post('/api/auth/login').send({
        email: credentials.email,
        password: credentials.password,
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.user).toMatchObject({
        phone: '+91 98765 43210',
        city: 'Mumbai',
        country: 'India',
      });
    });

    it('rejects malformed phone numbers during registration', async () => {
      const shortPhone = await registerUser(app, {
        phone: '123',
      });
      expect(shortPhone.response.status).toBe(400);
      expect(shortPhone.response.body.success).toBe(false);

      const lettersPhone = await registerUser(app, {
        phone: 'not-a-phone',
      });
      expect(lettersPhone.response.status).toBe(400);
      expect(lettersPhone.response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in a registered user with valid credentials and returns JWT token', async () => {
      const { credentials } = await registerUser(app, {
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'BobPassword123!',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: credentials.email,
        password: credentials.password,
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toEqual(expect.any(String));
      expect(response.body.data.user).toMatchObject({
        name: credentials.name,
        email: credentials.email,
        role: 'user',
      });
      expect(response.body.data.user.password).toBeUndefined();
    });

    it('rejects login with an incorrect password', async () => {
      const { credentials } = await registerUser(app, {
        email: 'bob2@example.com',
        password: 'CorrectPassword123!',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: credentials.email,
        password: 'WrongPassword!',
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects login for a non-existent user', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'nonexistent@example.com',
        password: 'SomePassword123!',
      });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects login when email or password is missing', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'onlyemail@example.com',
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('rejects NoSQL operator injection payloads in login', async () => {
      await registerUser(app, {
        email: 'victim@example.com',
        password: 'VictimPassword123!',
      });

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: { $ne: null },
          password: { $ne: null },
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
});
