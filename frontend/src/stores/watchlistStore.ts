import { create } from 'zustand';
import type { Watchlist, WatchlistItem } from '@/types/api.types';
import { watchlistService } from '@/services/watchlist.service';
import type { Result } from '@/types/result.types';
import type { ApiError } from '@/types/api.types';

interface WatchlistState {
  watchlists: Watchlist[];
  activeWatchlistId: string | null;
  isLoading: boolean;
  error: string | null;
}

interface WatchlistActions {
  // CRUD operations
  fetchWatchlists: () => Promise<Result<Watchlist[], ApiError>>;
  createWatchlist: (name: string) => Promise<Result<Watchlist, ApiError>>;
  deleteWatchlist: (id: string) => Promise<Result<void, ApiError>>;
  renameWatchlist: (id: string, name: string) => Promise<Result<Watchlist, ApiError>>;
  
  // Item operations
  addSymbol: (watchlistId: string, symbol: string, notes?: string) => Promise<Result<Watchlist, ApiError>>;
  removeSymbol: (watchlistId: string, symbol: string) => Promise<Result<Watchlist, ApiError>>;
  updateNotes: (watchlistId: string, symbol: string, notes: string) => Promise<Result<Watchlist, ApiError>>;
  
  // UI state
  setActiveWatchlist: (id: string | null) => void;
  
  // Selectors
  getActiveWatchlist: () => Watchlist | undefined;
  getSymbols: () => string[];
  isSymbolInWatchlist: (symbol: string) => boolean;
  
  // State management
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
}

type WatchlistStore = WatchlistState & WatchlistActions;

export const useWatchlistStore = create<WatchlistStore>((set, get) => ({
  // Initial state
  watchlists: [],
  activeWatchlistId: null,
  isLoading: false,
  error: null,

  // Actions
  fetchWatchlists: async () => {
    set({ isLoading: true, error: null });
    
    const result = await watchlistService.getAll();
    
    if (result.success) {
      const watchlists = result.data;
      set({
        watchlists,
        activeWatchlistId: watchlists.length > 0 ? (watchlists[0]?.id ?? null) : null,
        isLoading: false,
      });
      return { success: true, data: watchlists };
    } else {
      set({ isLoading: false, error: result.error.message });
      return { success: false, error: result.error };
    }
  },

  createWatchlist: async (name: string) => {
    set({ isLoading: true, error: null });
    
    const result = await watchlistService.create(name);
    
    if (result.success) {
      set((state) => ({
        watchlists: [...state.watchlists, result.data],
        activeWatchlistId: result.data.id,
        isLoading: false,
      }));
      return { success: true, data: result.data };
    } else {
      set({ isLoading: false, error: result.error.message });
      return { success: false, error: result.error };
    }
  },

  deleteWatchlist: async (id: string) => {
    set({ isLoading: true, error: null });
    
    const result = await watchlistService.delete(id);
    
    if (result.success) {
      set((state) => {
        const watchlists = state.watchlists.filter((w) => w.id !== id);
        return {
          watchlists,
          activeWatchlistId:
            state.activeWatchlistId === id
              ? (watchlists[0]?.id ?? null)
              : state.activeWatchlistId,
          isLoading: false,
        };
      });
      return { success: true, data: undefined };
    } else {
      set({ isLoading: false, error: result.error.message });
      return { success: false, error: result.error };
    }
  },

  renameWatchlist: async (id: string, name: string) => {
    const result = await watchlistService.rename(id, name);
    
    if (result.success) {
      set((state) => ({
        watchlists: state.watchlists.map((w) =>
          w.id === id ? { ...w, name } : w
        ),
      }));
      return { success: true, data: result.data };
    } else {
      set({ error: result.error.message });
      return { success: false, error: result.error };
    }
  },

  addSymbol: async (watchlistId: string, symbol: string, notes?: string) => {
    const result = await watchlistService.addSymbol(watchlistId, symbol, notes);
    
    if (result.success) {
      set((state) => ({
        watchlists: state.watchlists.map((w) =>
          w.id === watchlistId ? result.data : w
        ),
      }));
      return { success: true, data: result.data };
    } else {
      set({ error: result.error.message });
      return { success: false, error: result.error };
    }
  },

  removeSymbol: async (watchlistId: string, symbol: string) => {
    const result = await watchlistService.removeSymbol(watchlistId, symbol);
    
    if (result.success) {
      set((state) => ({
        watchlists: state.watchlists.map((w) =>
          w.id === watchlistId ? result.data : w
        ),
      }));
      return { success: true, data: result.data };
    } else {
      set({ error: result.error.message });
      return { success: false, error: result.error };
    }
  },

  updateNotes: async (watchlistId: string, symbol: string, notes: string) => {
    const result = await watchlistService.updateNotes(watchlistId, symbol, notes);
    
    if (result.success) {
      set((state) => ({
        watchlists: state.watchlists.map((w) =>
          w.id === watchlistId ? result.data : w
        ),
      }));
      return { success: true, data: result.data };
    } else {
      set({ error: result.error.message });
      return { success: false, error: result.error };
    }
  },

  setActiveWatchlist: (id: string | null) => {
    set({ activeWatchlistId: id });
  },

  getActiveWatchlist: () => {
    const { watchlists, activeWatchlistId } = get();
    return watchlists.find((w) => w.id === activeWatchlistId);
  },

  getSymbols: () => {
    const watchlist = get().getActiveWatchlist();
    return watchlist?.items.map((item) => item.symbol) ?? [];
  },

  isSymbolInWatchlist: (symbol: string) => {
    const symbols = get().getSymbols();
    return symbols.includes(symbol.toUpperCase());
  },

  setLoading: (loading: boolean) => set({ isLoading: loading }),
  setError: (error: string | null) => set({ error }),
  clearError: () => set({ error: null }),
}));
