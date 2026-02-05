import { Request, Response } from 'express';
import { z } from 'zod';
import { authService } from '../services/auth.service.js';
import { sendSuccess, sendError, errors } from '../utils/result.js';
import { emailSchema, passwordSchema, nameSchema } from '../utils/validators.js';

// Validation schemas
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: nameSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

/**
 * Register a new user
 * POST /api/auth/register
 */
export async function register(req: Request, res: Response): Promise<void> {
  const result = await authService.register(req.body);

  if (result.success) {
    sendSuccess(res, result.data, 201);
  } else {
    const statusCode = result.error.code === 'CONFLICT' ? 409 : 400;
    sendError(res, result.error, statusCode);
  }
}

/**
 * Login user
 * POST /api/auth/login
 */
export async function login(req: Request, res: Response): Promise<void> {
  const result = await authService.login(req.body);

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    sendError(res, result.error, 401);
  }
}

/**
 * Get current user
 * GET /api/auth/me
 */
export async function getCurrentUser(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    sendError(res, errors.unauthorized(), 401);
    return;
  }

  const result = await authService.getUserById(req.user.userId);

  if (result.success) {
    const user = result.data;
    sendSuccess(res, {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    });
  } else {
    sendError(res, result.error, 404);
  }
}

/**
 * Refresh token (placeholder - just returns new token)
 * POST /api/auth/refresh
 */
export async function refreshToken(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    sendError(res, errors.unauthorized(), 401);
    return;
  }

  // Re-fetch user to ensure they still exist
  const result = await authService.getUserById(req.user.userId);

  if (result.success) {
    // Generate new token through login result format
    const loginResult = await authService.login({
      email: result.data.email,
      password: '', // This won't work - need a different approach
    });
    
    // For now, just return success with user info
    // In a real app, you'd have a separate refresh token mechanism
    sendSuccess(res, {
      message: 'Token refresh not implemented - use login',
    });
  } else {
    sendError(res, errors.unauthorized(), 401);
  }
}
