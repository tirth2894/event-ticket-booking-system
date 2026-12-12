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
const jwtSecret = rawJwtSecret || crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongodbUri:
    process.env.MONGODB_URI || 'mongodb://localhost:27017/event_ticket_booking',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
