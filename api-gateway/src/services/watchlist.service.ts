import { Types } from 'mongoose';
import { Watchlist, IWatchlistDocument } from '../models/Watchlist.model.js';
import { ok, err, type Result } from '../types/result.types.js';
import type { ApiError } from '../types/api.types.js';
import { createError } from '../utils/result.js';

class WatchlistService {
  /**
   * Get all watchlists for a user
   */
  async getAll(userId: string): Promise<Result<IWatchlistDocument[], ApiError>> {
    const watchlists = await Watchlist.find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 });
    return ok(watchlists);
  }

  /**
   * Get a single watchlist by ID
   */
  async getById(
    userId: string,
    watchlistId: string
  ): Promise<Result<IWatchlistDocument, ApiError>> {
    const watchlist = await Watchlist.findOne({
      _id: new Types.ObjectId(watchlistId),
      userId: new Types.ObjectId(userId),
    });

    if (!watchlist) {
      return err(createError('NOT_FOUND', 'Watchlist not found'));
    }

    return ok(watchlist);
  }

  /**
   * Create a new watchlist
   */
  async create(
    userId: string,
    name: string
  ): Promise<Result<IWatchlistDocument, ApiError>> {
    // Check for duplicate name
    const existing = await Watchlist.findOne({
      userId: new Types.ObjectId(userId),
      name,
    });

    if (existing) {
      return err(createError('CONFLICT', 'Watchlist with this name already exists'));
    }

    const watchlist = await Watchlist.create({
      userId: new Types.ObjectId(userId),
      name,
      items: [],
    });

    return ok(watchlist);
  }

  /**
   * Update watchlist name
   */
  async rename(
    userId: string,
    watchlistId: string,
    name: string
  ): Promise<Result<IWatchlistDocument, ApiError>> {
    // Check for duplicate name
    const existing = await Watchlist.findOne({
      userId: new Types.ObjectId(userId),
      name,
      _id: { $ne: new Types.ObjectId(watchlistId) },
    });

    if (existing) {
      return err(createError('CONFLICT', 'Watchlist with this name already exists'));
    }

    const watchlist = await Watchlist.findOneAndUpdate(
      {
        _id: new Types.ObjectId(watchlistId),
        userId: new Types.ObjectId(userId),
      },
      { name },
      { new: true }
    );

    if (!watchlist) {
      return err(createError('NOT_FOUND', 'Watchlist not found'));
    }

    return ok(watchlist);
  }

  /**
   * Delete a watchlist
   */
  async delete(userId: string, watchlistId: string): Promise<Result<void, ApiError>> {
    const result = await Watchlist.deleteOne({
      _id: new Types.ObjectId(watchlistId),
      userId: new Types.ObjectId(userId),
    });

    if (result.deletedCount === 0) {
      return err(createError('NOT_FOUND', 'Watchlist not found'));
    }

    return ok(undefined);
  }

  /**
   * Add a symbol to a watchlist
   */
  async addSymbol(
    userId: string,
    watchlistId: string,
    symbol: string,
    notes?: string
  ): Promise<Result<IWatchlistDocument, ApiError>> {
    const watchlist = await Watchlist.findOne({
      _id: new Types.ObjectId(watchlistId),
      userId: new Types.ObjectId(userId),
    });

    if (!watchlist) {
      return err(createError('NOT_FOUND', 'Watchlist not found'));
    }

    // Check if symbol already exists
    const symbolExists = watchlist.items.some(
      (item) => item.symbol === symbol.toUpperCase()
    );

    if (symbolExists) {
      return err(createError('CONFLICT', 'Symbol already in watchlist'));
    }

    // Check item limit
    if (watchlist.items.length >= 100) {
      return err(createError('VALIDATION_ERROR', 'Watchlist cannot have more than 100 items'));
    }

    watchlist.items.push({
      symbol: symbol.toUpperCase(),
      addedAt: new Date(),
      notes,
    });

    await watchlist.save();
    return ok(watchlist);
  }

  /**
   * Remove a symbol from a watchlist
   */
  async removeSymbol(
    userId: string,
    watchlistId: string,
    symbol: string
  ): Promise<Result<IWatchlistDocument, ApiError>> {
    const watchlist = await Watchlist.findOneAndUpdate(
      {
        _id: new Types.ObjectId(watchlistId),
        userId: new Types.ObjectId(userId),
      },
      {
        $pull: { items: { symbol: symbol.toUpperCase() } },
      },
      { new: true }
    );

    if (!watchlist) {
      return err(createError('NOT_FOUND', 'Watchlist not found'));
    }

    return ok(watchlist);
  }

  /**
   * Update notes for a symbol
   */
  async updateNotes(
    userId: string,
    watchlistId: string,
    symbol: string,
    notes: string
  ): Promise<Result<IWatchlistDocument, ApiError>> {
    const watchlist = await Watchlist.findOneAndUpdate(
      {
        _id: new Types.ObjectId(watchlistId),
        userId: new Types.ObjectId(userId),
        'items.symbol': symbol.toUpperCase(),
      },
      {
        $set: { 'items.$.notes': notes },
      },
      { new: true }
    );

    if (!watchlist) {
      return err(createError('NOT_FOUND', 'Watchlist or symbol not found'));
    }

    return ok(watchlist);
  }
}

export const watchlistService = new WatchlistService();
