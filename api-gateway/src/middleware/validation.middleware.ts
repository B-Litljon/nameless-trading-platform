import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { sendError, errors } from '../utils/result.js';
import { formatZodErrors } from '../utils/validators.js';

type RequestLocation = 'body' | 'query' | 'params';

/**
 * Create a validation middleware for a specific request location
 */
export function validate<T>(
  schema: ZodSchema<T>,
  location: RequestLocation = 'body'
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const dataToValidate = req[location];
    const result = schema.safeParse(dataToValidate);

    if (!result.success) {
      sendError(
        res,
        errors.validation('Validation failed', formatZodErrors(result.error)),
        400
      );
      return;
    }

    // Replace the original data with the validated/transformed data
    (req as Record<string, unknown>)[location] = result.data;
    next();
  };
}

/**
 * Validate request body
 */
export function validateBody<T>(schema: ZodSchema<T>) {
  return validate(schema, 'body');
}

/**
 * Validate query parameters
 */
export function validateQuery<T>(schema: ZodSchema<T>) {
  return validate(schema, 'query');
}

/**
 * Validate route parameters
 */
export function validateParams<T>(schema: ZodSchema<T>) {
  return validate(schema, 'params');
}
