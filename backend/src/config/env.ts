import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const rawJwtSecret = process.env.JWT_SECRET;

if (nodeEnv === 'production' && (!rawJwtSecret || rawJwtSecret.length < 32)) {
  throw new Error(
    'FATAL: JWT_SECRET must be set to a strong secret (>= 32 characters) in production.',
  );
}

// In non-production (dev/test) when JWT_SECRET is omitted, generate an ephemeral per-process secret
// instead of relying on a hardcoded fallback string.
const rawPort = process.env.PORT;
const parsedPort = rawPort ? Number(rawPort) : 5000;
if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
  throw new Error(`FATAL: Invalid PORT value "${rawPort}".`);
}

const rawMongoUri = process.env.MONGODB_URI?.trim();
if (nodeEnv === 'production' && !rawMongoUri) {
  throw new Error('FATAL: MONGODB_URI must be explicitly configured in production.');
}

const rawClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const corsOrigins = rawClientUrl
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const jwtSecret = rawJwtSecret || crypto.randomBytes(32).toString('hex');

export const env = {
  port: parsedPort,
  nodeEnv,
  mongodbUri: rawMongoUri || 'mongodb://localhost:27017/event_ticket_booking',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: corsOrigins[0] || 'http://localhost:5173',
  corsOrigins: corsOrigins.length > 0 ? corsOrigins : ['http://localhost:5173'],
};
