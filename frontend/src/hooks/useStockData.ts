import { useEffect, useCallback, useRef } from 'react';
import { useStockStore } from '@/stores/stockStore';
import { stockService } from '@/services/stock.service';
import { REFRESH_INTERVALS } from '@/lib/constants';
import type { IndicatorType, Period } from '@/types/stock.types';

interface UseStockDataOptions {
  symbol: string;
  autoRefresh?: boolean;
  fetchTechnical?: boolean;
  fetchFundamentals?: boolean;
}

/**
 * Hook for fetching and managing stock data
 */
export function useStockData(options: UseStockDataOptions) {
  const {
    symbol,
    autoRefresh = true,
    fetchTechnical = true,
    fetchFundamentals = true,
  } = options;

  const {
    setCurrentSymbol,
    setQuote,
    setHistory,
    setTechnical,
    setFundamentals,
    setLoadingQuote,
    setLoadingHistory,
    setLoadingTechnical,
    setLoadingFundamentals,
    setQuoteError,
    setHistoryError,
    setTechnicalError,
    setFundamentalsError,
    getCurrentQuote,
    getCurrentHistory,
    getCurrentTechnical,
    getCurrentFundamentals,
    selectedInterval,
    selectedPeriod,
    selectedIndicators,
  } = useStockStore();

  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch quote
  const fetchQuote = useCallback(async () => {
    if (!symbol) return;
    
    setLoadingQuote(true);
    const result = await stockService.getQuote(symbol);
    
    if (result.success) {
      setQuote(symbol, result.data);
    } else {
      setQuoteError(result.error.message);
    }
  }, [symbol, setLoadingQuote, setQuote, setQuoteError]);

  // Fetch history
  const fetchHistory = useCallback(async () => {
    if (!symbol) return;
    
    setLoadingHistory(true);
    const result = await stockService.getHistory({
      symbol,
      interval: selectedInterval,
      period: selectedPeriod,
    });
    
    if (result.success) {
      setHistory(symbol, result.data);
    } else {
      setHistoryError(result.error.message);
    }
  }, [symbol, selectedInterval, selectedPeriod, setLoadingHistory, setHistory, setHistoryError]);

  // Fetch technical indicators
  const fetchTechnicalData = useCallback(async () => {
    if (!symbol || !fetchTechnical || selectedIndicators.length === 0) return;
    
    setLoadingTechnical(true);
    const result = await stockService.getTechnical({
      symbol,
      indicators: selectedIndicators,
      period: selectedPeriod,
    });
    
    if (result.success) {
      setTechnical(symbol, result.data);
    } else {
      setTechnicalError(result.error.message);
    }
  }, [symbol, fetchTechnical, selectedIndicators, selectedPeriod, setLoadingTechnical, setTechnical, setTechnicalError]);

  // Fetch fundamentals
  const fetchFundamentalsData = useCallback(async () => {
    if (!symbol || !fetchFundamentals) return;
    
    setLoadingFundamentals(true);
    const result = await stockService.getFundamentals(symbol);
    
    if (result.success) {
      setFundamentals(symbol, result.data);
    } else {
      setFundamentalsError(result.error.message);
    }
  }, [symbol, fetchFundamentals, setLoadingFundamentals, setFundamentals, setFundamentalsError]);

  // Fetch all data
  const fetchAll = useCallback(async () => {
    await Promise.all([
      fetchQuote(),
      fetchHistory(),
      fetchTechnicalData(),
      fetchFundamentalsData(),
    ]);
  }, [fetchQuote, fetchHistory, fetchTechnicalData, fetchFundamentalsData]);

  // Refresh quote on interval
  const refresh = useCallback(() => {
    fetchQuote();
  }, [fetchQuote]);

  // Set current symbol and fetch initial data
  useEffect(() => {
    if (symbol) {
      setCurrentSymbol(symbol);
      fetchAll();
    }
  }, [symbol, setCurrentSymbol, fetchAll]);

  // Refetch history when interval/period changes
  useEffect(() => {
    if (symbol) {
      fetchHistory();
    }
  }, [selectedInterval, selectedPeriod, symbol, fetchHistory]);

  // Refetch technical when indicators change
  useEffect(() => {
    if (symbol && fetchTechnical) {
      fetchTechnicalData();
    }
  }, [selectedIndicators, symbol, fetchTechnical, fetchTechnicalData]);

  // Auto refresh quote
  useEffect(() => {
    if (autoRefresh && symbol) {
      refreshIntervalRef.current = setInterval(() => {
        refresh();
      }, REFRESH_INTERVALS.QUOTE);
    }

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [autoRefresh, symbol, refresh]);

  return {
    quote: getCurrentQuote(),
    history: getCurrentHistory(),
    technical: getCurrentTechnical(),
    fundamentals: getCurrentFundamentals(),
    isLoading: {
      quote: useStockStore.getState().isLoadingQuote,
      history: useStockStore.getState().isLoadingHistory,
      technical: useStockStore.getState().isLoadingTechnical,
      fundamentals: useStockStore.getState().isLoadingFundamentals,
    },
    errors: {
      quote: useStockStore.getState().quoteError,
      history: useStockStore.getState().historyError,
      technical: useStockStore.getState().technicalError,
      fundamentals: useStockStore.getState().fundamentalsError,
    },
    refresh,
    fetchAll,
    fetchQuote,
    fetchHistory,
    fetchTechnical: fetchTechnicalData,
    fetchFundamentals: fetchFundamentalsData,
  };
}
