import { NextFunction, Request, Response } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import mongoose from 'mongoose';
import { ZodError } from 'zod';

/**
 * Custom application error carrying an HTTP status code.
 */
export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

interface MongoServerError extends Error {
  code?: number;
  keyPattern?: Record<string, unknown>;
}

interface HttpParserError extends Error {
  status?: number;
  type?: string;
}

/**
 * Maps known validation, authentication, and database errors to safe HTTP responses.
 */
function resolveErrorDetails(err: Error): { statusCode: number; message: string } {
  if (err instanceof AppError) {
    return { statusCode: err.statusCode, message: err.message };
  }

  if (err instanceof ZodError) {
    const details = err.errors
      .map((issue) =>
        issue.path.length > 0
          ? `${issue.path.join('.')}: ${issue.message}`
          : issue.message,
      )
      .join('; ');
    return { statusCode: 400, message: details || 'Validation error' };
  }

  if (err instanceof TokenExpiredError) {
    return { statusCode: 401, message: 'Authentication token has expired' };
  }

  if (err instanceof JsonWebTokenError) {
    return { statusCode: 401, message: 'Invalid authentication token' };
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors)
      .map((item) => item.message)
      .join('; ');
    return { statusCode: 400, message: details || 'Validation error' };
  }

  if (err instanceof mongoose.Error.CastError) {
    return { statusCode: 400, message: 'Invalid identifier format' };
  }

  const mongoErr = err as MongoServerError;
  if (mongoErr.code === 11000) {
    const fields = Object.keys(mongoErr.keyPattern ?? {});
    const fieldLabel = fields.length > 0 ? fields.join(', ') : 'resource';
    return {
      statusCode: 409,
      message: `Duplicate value for ${fieldLabel}`,
    };
  }

  const parserErr = err as HttpParserError;
  if (parserErr.type === 'entity.too.large' || parserErr.status === 413) {
    return { statusCode: 413, message: 'Request payload is too large' };
  }

  if (err instanceof SyntaxError && 'body' in err) {
    return { statusCode: 400, message: 'Malformed JSON request body' };
  }

  const message =
    process.env.NODE_ENV !== 'production'
      ? err.message || 'Internal server error'
      : 'Internal server error';

  return { statusCode: 500, message };
}

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const { statusCode, message } = resolveErrorDetails(err);

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('Unhandled server error:', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}
