import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { errors } from '../utils/result.js';
import type { ApiResponse } from '../types/api.types.js';

/**
 * Default rate limiter for API routes
 */
export const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    const response: ApiResponse<never> = {
      success: false,
      error: errors.rateLimited(),
    };
    res.status(429).json(response);
  },
});

/**
 * Stricter rate limiter for auth routes
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    const response: ApiResponse<never> = {
      success: false,
      error: errors.rateLimited(),
    };
    res.status(429).json(response);
  },
});

/**
 * Rate limiter for analysis routes (external API calls)
 */
export const analysisLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    const response: ApiResponse<never> = {
      success: false,
      error: errors.rateLimited(),
    };
    res.status(429).json(response);
  },
});
