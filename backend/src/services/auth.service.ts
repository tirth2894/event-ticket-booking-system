import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../middlewares/errorHandler';
import { User, UserRole } from '../models/User';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

// Precomputed dummy bcrypt hash used to equalize timing when an email is not found
const DUMMY_PASSWORD_HASH =
  '$2a$10$CwTycUXWue0Thq9StjUM0uJ8u9kM6eD9k7xE1Z8H2T9mY5aZ2W6y2';

function signAuthToken(userId: string, role: UserRole): string {
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign({ sub: userId, role }, env.jwtSecret, options);
}

/**
 * Registers a standard user account. Admin self-registration is explicitly forbidden.
 */
export async function registerUser(input: RegisterInput) {
  if (input.role && input.role !== 'user') {
    throw new AppError(
      'Forbidden: admin accounts cannot be self-registered',
      403,
    );
  }

  const existingUser = await User.exists({ email: input.email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  const user = await User.create({
    name: input.name,
    email: input.email,
    ...(input.phone ? { phone: input.phone } : {}),
    ...(input.city ? { city: input.city } : {}),
    ...(input.country ? { country: input.country } : {}),
    password: input.password,
    role: 'user',
  });

  const token = signAuthToken(user.id, user.role);
  return {
    user: user.toJSON(),
    token,
  };
}

/**
 * Authenticates a user by email and password and issues a signed JWT.
 */
export async function loginUser(input: LoginInput) {
  const user = await User.findOne({ email: input.email }).select('+password');

  if (!user) {
    await bcrypt.compare(input.password, DUMMY_PASSWORD_HASH);
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await user.comparePassword(input.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signAuthToken(user.id, user.role);
  return {
    user: user.toJSON(),
    token,
  };
}
