import { useState, useEffect, useCallback } from 'react';
import { stockService } from '@/services/stock.service';
import type { 
  OHLCV, 
  Quote, 
  TimeSeriesPoint,
  Interval, 
  Period 
} from '@/types/stock.types';

interface ChartData {
  candles: OHLCV[];
  sma: TimeSeriesPoint[];
  quote: Quote | null;
}

interface UseChartDataResult {
  data: ChartData;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

interface UseChartDataOptions {
  interval?: Interval;
  period?: Period;
  smaPeriod?: number;
}

const DEFAULT_OPTIONS: Required<UseChartDataOptions> = {
  interval: '1d',
  period: '1y',
  smaPeriod: 20,
};

export function useChartData(
  symbol: string,
  options: UseChartDataOptions = {}
): UseChartDataResult {
  const { interval, period, smaPeriod } = { ...DEFAULT_OPTIONS, ...options };

  const [data, setData] = useState<ChartData>({
    candles: [],
    sma: [],
    quote: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!symbol) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Fetch all data in parallel
      const [historyResult, technicalResult, quoteResult] = await Promise.all([
        stockService.getHistory({ symbol, interval, period }),
        stockService.getTechnical({ 
          symbol, 
          indicators: ['sma'],
          period,
          smaPeriod,
        }),
        stockService.getQuote(symbol),
      ]);

      // Handle history result
      if (!historyResult.success) {
        throw new Error(historyResult.error.message);
      }

      // Handle technical result
      let smaData: TimeSeriesPoint[] = [];
      if (technicalResult.success && technicalResult.data.indicators.sma) {
        smaData = technicalResult.data.indicators.sma.series;
      }

      // Handle quote result
      let quoteData: Quote | null = null;
      if (quoteResult.success) {
        quoteData = quoteResult.data;
      }

      setData({
        candles: historyResult.data.candles,
        sma: smaData,
        quote: quoteData,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch chart data';
      setError(message);
      console.error('Chart data fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [symbol, interval, period, smaPeriod]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
  };
}
