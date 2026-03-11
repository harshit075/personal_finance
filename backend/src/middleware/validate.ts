import type { RequestHandler } from 'express';
import type { ZodSchema } from 'zod';
import { badRequest } from '../utils/httpErrors.js';

export function validateBody<T>(schema: ZodSchema<T>): RequestHandler {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return next(badRequest('Validation error', parsed.error.flatten()));
    req.body = parsed.data as any;
    next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>): RequestHandler {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) return next(badRequest('Validation error', parsed.error.flatten()));
    req.query = parsed.data as any;
    next();
  };
}

