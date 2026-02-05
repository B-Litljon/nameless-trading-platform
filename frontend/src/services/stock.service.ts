import { get, post } from './api';
import type { Result } from '@/types/result.types';
import type { ApiError } from '@/types/api.types';
import type {
  Quote,
  HistoryData,
  TechnicalIndicators,
  Fundamentals,
  Interval,
  Period,
  IndicatorType,
} from '@/types/stock.types';

interface GetHistoryParams {
  symbol: string;
  interval?: Interval;
  period?: Period;
  start?: string;
  end?: string;
}

interface GetTechnicalParams {
  symbol: string;
  indicators: IndicatorType[];
  period?: Period;
  rsiPeriod?: number;
  macdFast?: number;
  macdSlow?: number;
  macdSignal?: number;
  bbPeriod?: number;
  bbStd?: number;
  smaPeriod?: number;
  emaPeriod?: number;
  atrPeriod?: number;
}

class StockService {
  /**
   * Get current quote for a symbol
   */
  async getQuote(symbol: string): Promise<Result<Quote, ApiError>> {
    return get<Quote>(`/analysis/stock/${symbol.toUpperCase()}/quote`);
  }

  /**
   * Get historical OHLCV data
   */
  async getHistory(params: GetHistoryParams): Promise<Result<HistoryData, ApiError>> {
    const { symbol, interval = '1d', period = '1y', start, end } = params;
    
    return get<HistoryData>(`/analysis/stock/${symbol.toUpperCase()}/history`, {
      interval,
      period,
      start,
      end,
    });
  }

  /**
   * Get technical indicators
   */
  async getTechnical(params: GetTechnicalParams): Promise<Result<TechnicalIndicators, ApiError>> {
    const {
      symbol,
      indicators,
      period = '6mo',
      rsiPeriod,
      macdFast,
      macdSlow,
      macdSignal,
      bbPeriod,
      bbStd,
      smaPeriod,
      emaPeriod,
      atrPeriod,
    } = params;

    return get<TechnicalIndicators>(`/analysis/stock/${symbol.toUpperCase()}/technical`, {
      indicators: indicators.join(','),
      period,
      rsi_period: rsiPeriod,
      macd_fast: macdFast,
      macd_slow: macdSlow,
      macd_signal: macdSignal,
      bb_period: bbPeriod,
      bb_std: bbStd,
      sma_period: smaPeriod,
      ema_period: emaPeriod,
      atr_period: atrPeriod,
    });
  }

  /**
   * Get fundamental data
   */
  async getFundamentals(symbol: string): Promise<Result<Fundamentals, ApiError>> {
    return get<Fundamentals>(`/analysis/stock/${symbol.toUpperCase()}/fundamental`);
  }

  /**
   * Get quotes for multiple symbols (batch)
   */
  async getBatchQuotes(symbols: string[]): Promise<Result<Record<string, Quote>, ApiError>> {
    return post<Record<string, Quote>>('/analysis/stock/batch/quotes', {
      symbols: symbols.map((s) => s.toUpperCase()),
    });
  }

  /**
   * Search for symbols
   */
  async search(query: string): Promise<Result<Array<{ symbol: string; name: string }>, ApiError>> {
    return get<Array<{ symbol: string; name: string }>>('/analysis/stock/search', { q: query });
  }
}

export const stockService = new StockService();
