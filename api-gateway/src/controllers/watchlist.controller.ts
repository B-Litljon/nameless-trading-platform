import { Request, Response } from 'express';
import { z } from 'zod';
import { watchlistService } from '../services/watchlist.service.js';
import { sendSuccess, sendError, errors } from '../utils/result.js';

// Validation schemas
export const createWatchlistSchema = z.object({
  name: z.string().min(1).max(100),
});

export const updateWatchlistSchema = z.object({
  name: z.string().min(1).max(100).optional(),
});

export const addSymbolSchema = z.object({
  symbol: z.string().min(1).max(10).transform((s) => s.toUpperCase()),
  notes: z.string().max(500).optional(),
});

export const updateNotesSchema = z.object({
  notes: z.string().max(500),
});

export const watchlistIdSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid watchlist ID'),
});

export const symbolParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid watchlist ID'),
  symbol: z.string().min(1).max(10).transform((s) => s.toUpperCase()),
});

/**
 * Get all watchlists for the current user
 * GET /api/watchlists
 */
export async function getAll(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    sendError(res, errors.unauthorized(), 401);
    return;
  }

  const result = await watchlistService.getAll(req.user.userId);

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    sendError(res, result.error);
  }
}

/**
 * Get a single watchlist
 * GET /api/watchlists/:id
 */
export async function getById(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    sendError(res, errors.unauthorized(), 401);
    return;
  }

  const { id } = req.params;
  const result = await watchlistService.getById(req.user.userId, id!);

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    const statusCode = result.error.code === 'NOT_FOUND' ? 404 : 400;
    sendError(res, result.error, statusCode);
  }
}

/**
 * Create a new watchlist
 * POST /api/watchlists
 */
export async function create(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    sendError(res, errors.unauthorized(), 401);
    return;
  }

  const { name } = req.body;
  const result = await watchlistService.create(req.user.userId, name);

  if (result.success) {
    sendSuccess(res, result.data, 201);
  } else {
    const statusCode = result.error.code === 'CONFLICT' ? 409 : 400;
    sendError(res, result.error, statusCode);
  }
}

/**
 * Update a watchlist (rename)
 * PATCH /api/watchlists/:id
 */
export async function update(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    sendError(res, errors.unauthorized(), 401);
    return;
  }

  const { id } = req.params;
  const { name } = req.body;

  if (!name) {
    sendError(res, errors.validation('Name is required'));
    return;
  }

  const result = await watchlistService.rename(req.user.userId, id!, name);

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    const statusCode = result.error.code === 'NOT_FOUND' ? 404 : 
                       result.error.code === 'CONFLICT' ? 409 : 400;
    sendError(res, result.error, statusCode);
  }
}

/**
 * Delete a watchlist
 * DELETE /api/watchlists/:id
 */
export async function remove(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    sendError(res, errors.unauthorized(), 401);
    return;
  }

  const { id } = req.params;
  const result = await watchlistService.delete(req.user.userId, id!);

  if (result.success) {
    sendSuccess(res, { message: 'Watchlist deleted' });
  } else {
    const statusCode = result.error.code === 'NOT_FOUND' ? 404 : 400;
    sendError(res, result.error, statusCode);
  }
}

/**
 * Add a symbol to a watchlist
 * POST /api/watchlists/:id/symbols
 */
export async function addSymbol(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    sendError(res, errors.unauthorized(), 401);
    return;
  }

  const { id } = req.params;
  const { symbol, notes } = req.body;

  const result = await watchlistService.addSymbol(
    req.user.userId,
    id!,
    symbol,
    notes
  );

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    const statusCode = result.error.code === 'NOT_FOUND' ? 404 :
                       result.error.code === 'CONFLICT' ? 409 : 400;
    sendError(res, result.error, statusCode);
  }
}

/**
 * Remove a symbol from a watchlist
 * DELETE /api/watchlists/:id/symbols/:symbol
 */
export async function removeSymbol(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    sendError(res, errors.unauthorized(), 401);
    return;
  }

  const { id, symbol } = req.params;
  const result = await watchlistService.removeSymbol(
    req.user.userId,
    id!,
    symbol!
  );

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    const statusCode = result.error.code === 'NOT_FOUND' ? 404 : 400;
    sendError(res, result.error, statusCode);
  }
}

/**
 * Update notes for a symbol
 * PATCH /api/watchlists/:id/symbols/:symbol
 */
export async function updateNotes(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    sendError(res, errors.unauthorized(), 401);
    return;
  }

  const { id, symbol } = req.params;
  const { notes } = req.body;

  const result = await watchlistService.updateNotes(
    req.user.userId,
    id!,
    symbol!,
    notes
  );

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    const statusCode = result.error.code === 'NOT_FOUND' ? 404 : 400;
    sendError(res, result.error, statusCode);
  }
}
