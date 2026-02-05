import { get, post, put, del, patch } from './api';
import type { Result } from '@/types/result.types';
import type { ApiError, Watchlist } from '@/types/api.types';

class WatchlistService {
  /**
   * Get all watchlists for the current user
   */
  async getAll(): Promise<Result<Watchlist[], ApiError>> {
    return get<Watchlist[]>('/watchlists');
  }

  /**
   * Get a single watchlist by ID
   */
  async getById(id: string): Promise<Result<Watchlist, ApiError>> {
    return get<Watchlist>(`/watchlists/${id}`);
  }

  /**
   * Create a new watchlist
   */
  async create(name: string): Promise<Result<Watchlist, ApiError>> {
    return post<Watchlist>('/watchlists', { name });
  }

  /**
   * Delete a watchlist
   */
  async delete(id: string): Promise<Result<void, ApiError>> {
    return del<void>(`/watchlists/${id}`);
  }

  /**
   * Rename a watchlist
   */
  async rename(id: string, name: string): Promise<Result<Watchlist, ApiError>> {
    return patch<Watchlist>(`/watchlists/${id}`, { name });
  }

  /**
   * Add a symbol to a watchlist
   */
  async addSymbol(
    watchlistId: string,
    symbol: string,
    notes?: string
  ): Promise<Result<Watchlist, ApiError>> {
    return post<Watchlist>(`/watchlists/${watchlistId}/symbols`, {
      symbol: symbol.toUpperCase(),
      notes,
    });
  }

  /**
   * Remove a symbol from a watchlist
   */
  async removeSymbol(
    watchlistId: string,
    symbol: string
  ): Promise<Result<Watchlist, ApiError>> {
    return del<Watchlist>(`/watchlists/${watchlistId}/symbols/${symbol.toUpperCase()}`);
  }

  /**
   * Update notes for a symbol in a watchlist
   */
  async updateNotes(
    watchlistId: string,
    symbol: string,
    notes: string
  ): Promise<Result<Watchlist, ApiError>> {
    return patch<Watchlist>(`/watchlists/${watchlistId}/symbols/${symbol.toUpperCase()}`, {
      notes,
    });
  }
}

export const watchlistService = new WatchlistService();
