import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodSchema } from 'zod';
import { AppError } from './errorHandler';

/**
 * Validates `req.body` against a Zod schema and replaces it with parsed data.
 */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    req.body = schema.parse(req.body);
    next();
  };
}

/**
 * Validates `req.query` against a Zod schema and stores parsed query on `res.locals.query`.
 */
export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    res.locals.query = schema.parse(req.query);
    next();
  };
}

/**
 * Ensures a route parameter is a valid MongoDB ObjectId before reaching controllers.
 */
export function validateObjectId(paramName = 'id') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const value = req.params[paramName];
    if (typeof value !== 'string' || !mongoose.isValidObjectId(value)) {
      throw new AppError(`Invalid ${paramName} parameter`, 400);
    }
    next();
  };
}

/**
 * Extracts a required string route parameter safely.
 */
export function getRequiredParam(req: Request, paramName = 'id'): string {
  const value = req.params[paramName];
  if (typeof value !== 'string' || !value) {
    throw new AppError(`Invalid ${paramName} parameter`, 400);
  }
  return value;
}
