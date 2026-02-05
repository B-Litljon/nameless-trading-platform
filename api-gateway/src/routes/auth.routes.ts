import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validation.middleware.js';
import { authLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

// Apply rate limiting to all auth routes
router.use(authLimiter);

// Public routes
router.post(
  '/register',
  validateBody(authController.registerSchema),
  authController.register
);

router.post(
  '/login',
  validateBody(authController.loginSchema),
  authController.login
);

// Protected routes
router.get('/me', authenticate, authController.getCurrentUser);
router.post('/refresh', authenticate, authController.refreshToken);

export { router as authRoutes };
