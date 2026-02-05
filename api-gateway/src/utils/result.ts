import type { ApiError, ApiResponse } from '../types/api.types.js';
import { Response } from 'express';

/**
 * Send a successful API response
 */
export function sendSuccess<T>(res: Response, data: T, statusCode = 200): void {
  const response: ApiResponse<T> = {
    success: true,
    data,
  };
  res.status(statusCode).json(response);
}

/**
 * Send an error API response
 */
export function sendError(
  res: Response,
  error: ApiError,
  statusCode = 400
): void {
  const response: ApiResponse<never> = {
    success: false,
    error,
  };
  res.status(statusCode).json(response);
}

/**
 * Create an ApiError object
 */
export function createError(
  code: ApiError['code'],
  message: string,
  details?: Record<string, unknown>
): ApiError {
  return { code, message, details };
}

/**
 * Common error responses
 */
export const errors = {
  unauthorized: (message = 'Unauthorized'): ApiError =>
    createError('UNAUTHORIZED', message),

  notFound: (resource = 'Resource'): ApiError =>
    createError('NOT_FOUND', `${resource} not found`),

  validation: (message: string, details?: Record<string, unknown>): ApiError =>
    createError('VALIDATION_ERROR', message, details),

  conflict: (message: string): ApiError =>
    createError('CONFLICT', message),

  internal: (message = 'Internal server error'): ApiError =>
    createError('INTERNAL_ERROR', message),

  rateLimited: (): ApiError =>
    createError('RATE_LIMITED', 'Too many requests, please try again later'),
};
