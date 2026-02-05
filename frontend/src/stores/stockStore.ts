import { create } from 'zustand';
import type { Quote, HistoryData, TechnicalIndicators, Fundamentals, Interval, Period, IndicatorType } from '@/types/stock.types';

interface StockState {
  // Current symbol being viewed
  currentSymbol: string | null;
  
  // Data cache (keyed by symbol)
  quotes: Map<string, Quote>;
  history: Map<string, HistoryData>;
  technical: Map<string, TechnicalIndicators>;
  fundamentals: Map<string, Fundamentals>;
  
  // UI state
  selectedInterval: Interval;
  selectedPeriod: Period;
  selectedIndicators: IndicatorType[];
  
  // Loading states
  isLoadingQuote: boolean;
  isLoadingHistory: boolean;
  isLoadingTechnical: boolean;
  isLoadingFundamentals: boolean;
  
  // Error states
  quoteError: string | null;
  historyError: string | null;
  technicalError: string | null;
  fundamentalsError: string | null;
}

interface StockActions {
  setCurrentSymbol: (symbol: string) => void;
  
  // Data setters
  setQuote: (symbol: string, quote: Quote) => void;
  setHistory: (symbol: string, history: HistoryData) => void;
  setTechnical: (symbol: string, technical: TechnicalIndicators) => void;
  setFundamentals: (symbol: string, fundamentals: Fundamentals) => void;
  
  // Batch quote update (for watchlist)
  setBatchQuotes: (quotes: Record<string, Quote>) => void;
  
  // UI actions
  setInterval: (interval: Interval) => void;
  setPeriod: (period: Period) => void;
  setIndicators: (indicators: IndicatorType[]) => void;
  toggleIndicator: (indicator: IndicatorType) => void;
  
  // Loading state setters
  setLoadingQuote: (loading: boolean) => void;
  setLoadingHistory: (loading: boolean) => void;
  setLoadingTechnical: (loading: boolean) => void;
  setLoadingFundamentals: (loading: boolean) => void;
  
  // Error setters
  setQuoteError: (error: string | null) => void;
  setHistoryError: (error: string | null) => void;
  setTechnicalError: (error: string | null) => void;
  setFundamentalsError: (error: string | null) => void;
  
  // Selectors (computed)
  getCurrentQuote: () => Quote | undefined;
  getCurrentHistory: () => HistoryData | undefined;
  getCurrentTechnical: () => TechnicalIndicators | undefined;
  getCurrentFundamentals: () => Fundamentals | undefined;
  
  // Clear cache
  clearCache: () => void;
}

type StockStore = StockState & StockActions;

export const useStockStore = create<StockStore>((set, get) => ({
  // Initial state
  currentSymbol: null,
  quotes: new Map(),
  history: new Map(),
  technical: new Map(),
  fundamentals: new Map(),
  selectedInterval: '1d',
  selectedPeriod: '1y',
  selectedIndicators: ['rsi', 'macd'],
  isLoadingQuote: false,
  isLoadingHistory: false,
  isLoadingTechnical: false,
  isLoadingFundamentals: false,
  quoteError: null,
  historyError: null,
  technicalError: null,
  fundamentalsError: null,

  // Actions
  setCurrentSymbol: (symbol: string) => {
    set({ currentSymbol: symbol.toUpperCase() });
  },

  setQuote: (symbol: string, quote: Quote) => {
    set((state) => {
      const quotes = new Map(state.quotes);
      quotes.set(symbol.toUpperCase(), quote);
      return { quotes, isLoadingQuote: false, quoteError: null };
    });
  },

  setHistory: (symbol: string, history: HistoryData) => {
    set((state) => {
      const historyMap = new Map(state.history);
      historyMap.set(symbol.toUpperCase(), history);
      return { history: historyMap, isLoadingHistory: false, historyError: null };
    });
  },

  setTechnical: (symbol: string, technical: TechnicalIndicators) => {
    set((state) => {
      const technicalMap = new Map(state.technical);
      technicalMap.set(symbol.toUpperCase(), technical);
      return { technical: technicalMap, isLoadingTechnical: false, technicalError: null };
    });
  },

  setFundamentals: (symbol: string, fundamentals: Fundamentals) => {
    set((state) => {
      const fundamentalsMap = new Map(state.fundamentals);
      fundamentalsMap.set(symbol.toUpperCase(), fundamentals);
      return { fundamentals: fundamentalsMap, isLoadingFundamentals: false, fundamentalsError: null };
    });
  },

  setBatchQuotes: (quotes: Record<string, Quote>) => {
    set((state) => {
      const quotesMap = new Map(state.quotes);
      Object.entries(quotes).forEach(([symbol, quote]) => {
        quotesMap.set(symbol.toUpperCase(), quote);
      });
      return { quotes: quotesMap };
    });
  },

  setInterval: (interval: Interval) => {
    set({ selectedInterval: interval });
  },

  setPeriod: (period: Period) => {
    set({ selectedPeriod: period });
  },

  setIndicators: (indicators: IndicatorType[]) => {
    set({ selectedIndicators: indicators });
  },

  toggleIndicator: (indicator: IndicatorType) => {
    set((state) => {
      const indicators = state.selectedIndicators.includes(indicator)
        ? state.selectedIndicators.filter((i) => i !== indicator)
        : [...state.selectedIndicators, indicator];
      return { selectedIndicators: indicators };
    });
  },

  setLoadingQuote: (loading: boolean) => set({ isLoadingQuote: loading }),
  setLoadingHistory: (loading: boolean) => set({ isLoadingHistory: loading }),
  setLoadingTechnical: (loading: boolean) => set({ isLoadingTechnical: loading }),
  setLoadingFundamentals: (loading: boolean) => set({ isLoadingFundamentals: loading }),

  setQuoteError: (error: string | null) => set({ quoteError: error, isLoadingQuote: false }),
  setHistoryError: (error: string | null) => set({ historyError: error, isLoadingHistory: false }),
  setTechnicalError: (error: string | null) => set({ technicalError: error, isLoadingTechnical: false }),
  setFundamentalsError: (error: string | null) => set({ fundamentalsError: error, isLoadingFundamentals: false }),

  getCurrentQuote: () => {
    const { currentSymbol, quotes } = get();
    return currentSymbol ? quotes.get(currentSymbol) : undefined;
  },

  getCurrentHistory: () => {
    const { currentSymbol, history } = get();
    return currentSymbol ? history.get(currentSymbol) : undefined;
  },

  getCurrentTechnical: () => {
    const { currentSymbol, technical } = get();
    return currentSymbol ? technical.get(currentSymbol) : undefined;
  },

  getCurrentFundamentals: () => {
    const { currentSymbol, fundamentals } = get();
    return currentSymbol ? fundamentals.get(currentSymbol) : undefined;
  },

  clearCache: () => {
    set({
      quotes: new Map(),
      history: new Map(),
      technical: new Map(),
      fundamentals: new Map(),
    });
  },
}));
