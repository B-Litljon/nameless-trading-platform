import { useEffect, useCallback, useRef } from 'react';
import { useWatchlistStore } from '@/stores/watchlistStore';
import { useStockStore } from '@/stores/stockStore';
import { stockService } from '@/services/stock.service';
import { REFRESH_INTERVALS } from '@/lib/constants';

interface UseWatchlistOptions {
  autoRefreshQuotes?: boolean;
}

/**
 * Hook for watchlist management
 */
export function useWatchlist(options: UseWatchlistOptions = {}) {
  const { autoRefreshQuotes = true } = options;

  const {
    watchlists,
    activeWatchlistId,
    isLoading,
    error,
    fetchWatchlists,
    createWatchlist,
    deleteWatchlist,
    renameWatchlist,
    addSymbol,
    removeSymbol,
    updateNotes,
    setActiveWatchlist,
    getActiveWatchlist,
    getSymbols,
    isSymbolInWatchlist,
    clearError,
  } = useWatchlistStore();

  const { setBatchQuotes } = useStockStore();
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch watchlists on mount
  useEffect(() => {
    fetchWatchlists();
  }, [fetchWatchlists]);

  // Fetch quotes for watchlist symbols
  const refreshQuotes = useCallback(async () => {
    const symbols = getSymbols();
    if (symbols.length === 0) return;

    const result = await stockService.getBatchQuotes(symbols);
    if (result.success) {
      setBatchQuotes(result.data);
    }
  }, [getSymbols, setBatchQuotes]);

  // Auto refresh quotes
  useEffect(() => {
    if (autoRefreshQuotes) {
      // Initial fetch
      refreshQuotes();

      // Set up interval
      refreshIntervalRef.current = setInterval(() => {
        refreshQuotes();
      }, REFRESH_INTERVALS.WATCHLIST);
    }

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [autoRefreshQuotes, refreshQuotes, activeWatchlistId]);

  // Add symbol with validation
  const addToWatchlist = useCallback(
    async (symbol: string, notes?: string) => {
      if (!activeWatchlistId) {
        return { success: false, error: { code: 'VALIDATION_ERROR' as const, message: 'No active watchlist' } };
      }
      
      if (isSymbolInWatchlist(symbol)) {
        return { success: false, error: { code: 'VALIDATION_ERROR' as const, message: 'Symbol already in watchlist' } };
      }

      const result = await addSymbol(activeWatchlistId, symbol, notes);
      if (result.success) {
        refreshQuotes();
      }
      return result;
    },
    [activeWatchlistId, isSymbolInWatchlist, addSymbol, refreshQuotes]
  );

  // Remove symbol
  const removeFromWatchlist = useCallback(
    async (symbol: string) => {
      if (!activeWatchlistId) {
        return { success: false, error: { code: 'VALIDATION_ERROR' as const, message: 'No active watchlist' } };
      }
      return removeSymbol(activeWatchlistId, symbol);
    },
    [activeWatchlistId, removeSymbol]
  );

  return {
    watchlists,
    activeWatchlist: getActiveWatchlist(),
    activeWatchlistId,
    symbols: getSymbols(),
    isLoading,
    error,
    fetchWatchlists,
    createWatchlist,
    deleteWatchlist,
    renameWatchlist,
    addToWatchlist,
    removeFromWatchlist,
    updateNotes: (symbol: string, notes: string) => {
      if (!activeWatchlistId) return Promise.reject(new Error('No active watchlist'));
      return updateNotes(activeWatchlistId, symbol, notes);
    },
    setActiveWatchlist,
    isSymbolInWatchlist,
    refreshQuotes,
    clearError,
  };
}
