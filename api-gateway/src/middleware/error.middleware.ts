import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from '../utils/logger.js';
import { sendError, errors } from '../utils/result.js';
import { formatZodErrors } from '../utils/validators.js';

/**
 * Global error handler middleware
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  logger.error(`Error handling ${req.method} ${req.path}:`, err.message);

  // Zod validation error
  if (err instanceof ZodError) {
    sendError(
      res,
      errors.validation('Validation failed', formatZodErrors(err)),
      400
    );
    return;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    sendError(res, errors.validation(err.message), 400);
    return;
  }

  // Mongoose duplicate key error
  if (err.name === 'MongoServerError' && (err as unknown as { code: number }).code === 11000) {
    sendError(res, errors.conflict('Resource already exists'), 409);
    return;
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    sendError(res, errors.validation('Invalid ID format'), 400);
    return;
  }

  // Default to internal server error
  sendError(res, errors.internal(), 500);
}

/**
 * 404 handler for unknown routes
 */
export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, errors.notFound('Route'), 404);
}
