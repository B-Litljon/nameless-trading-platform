import { Router } from 'express';
import * as analysisController from '../controllers/analysis.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.middleware.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validation.middleware.js';
import { analysisLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

// Apply rate limiting to all analysis routes
router.use(analysisLimiter);

// Health check (public)
router.get('/health', analysisController.healthCheck);

// Search (public with optional auth for personalization)
router.get(
  '/stock/search',
  optionalAuth,
  validateQuery(analysisController.searchQuerySchema),
  analysisController.search
);

// Batch quotes (authenticated - for watchlist)
router.post(
  '/stock/batch/quotes',
  authenticate,
  validateBody(analysisController.batchQuotesSchema),
  analysisController.getBatchQuotes
);

// Single stock routes (public with optional auth)
router.get(
  '/stock/:symbol/quote',
  optionalAuth,
  validateParams(analysisController.symbolParamSchema),
  analysisController.getQuote
);

router.get(
  '/stock/:symbol/history',
  optionalAuth,
  validateParams(analysisController.symbolParamSchema),
  validateQuery(analysisController.historyQuerySchema),
  analysisController.getHistory
);

router.get(
  '/stock/:symbol/technical',
  optionalAuth,
  validateParams(analysisController.symbolParamSchema),
  validateQuery(analysisController.technicalQuerySchema),
  analysisController.getTechnical
);

router.get(
  '/stock/:symbol/fundamental',
  optionalAuth,
  validateParams(analysisController.symbolParamSchema),
  analysisController.getFundamental
);

export { router as analysisRoutes };
