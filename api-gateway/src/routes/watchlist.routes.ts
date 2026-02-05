import { Router } from 'express';
import * as watchlistController from '../controllers/watchlist.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody, validateParams } from '../middleware/validation.middleware.js';

const router = Router();

// All watchlist routes require authentication
router.use(authenticate);

// Watchlist CRUD
router.get('/', watchlistController.getAll);

router.get(
  '/:id',
  validateParams(watchlistController.watchlistIdSchema),
  watchlistController.getById
);

router.post(
  '/',
  validateBody(watchlistController.createWatchlistSchema),
  watchlistController.create
);

router.patch(
  '/:id',
  validateParams(watchlistController.watchlistIdSchema),
  validateBody(watchlistController.updateWatchlistSchema),
  watchlistController.update
);

router.delete(
  '/:id',
  validateParams(watchlistController.watchlistIdSchema),
  watchlistController.remove
);

// Symbol operations
router.post(
  '/:id/symbols',
  validateParams(watchlistController.watchlistIdSchema),
  validateBody(watchlistController.addSymbolSchema),
  watchlistController.addSymbol
);

router.delete(
  '/:id/symbols/:symbol',
  validateParams(watchlistController.symbolParamSchema),
  watchlistController.removeSymbol
);

router.patch(
  '/:id/symbols/:symbol',
  validateParams(watchlistController.symbolParamSchema),
  validateBody(watchlistController.updateNotesSchema),
  watchlistController.updateNotes
);

export { router as watchlistRoutes };
