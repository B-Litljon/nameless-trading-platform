/**
 * Stock and analysis data types
 */

export type MarketState = 'PRE' | 'REGULAR' | 'POST' | 'CLOSED';

export type Interval = '1m' | '5m' | '15m' | '1h' | '1d' | '1wk' | '1mo';

export type Period = '1d' | '5d' | '1mo' | '3mo' | '6mo' | '1y' | '2y' | '5y' | 'max';

export type IndicatorType = 'rsi' | 'macd' | 'bollinger' | 'sma' | 'ema' | 'atr' | 'obv';

export type TrendSignal = 'BULLISH' | 'BEARISH' | 'NEUTRAL';

export type RSISignal = 'OVERSOLD' | 'NEUTRAL' | 'OVERBOUGHT';

// Quote data
export interface Quote {
  symbol: string;
  price: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  previousClose: number;
  change: number;
  changePercent: number;
  timestamp: string;
  marketState: MarketState;
}

// OHLCV candle
export interface OHLCV {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// Historical data response
export interface HistoryData {
  symbol: string;
  interval: Interval;
  candles: OHLCV[];
}

// Time series point
export interface TimeSeriesPoint {
  timestamp: string;
  value: number;
}

// RSI indicator
export interface RSIData {
  period: number;
  current: number;
  signal: RSISignal;
  series: TimeSeriesPoint[];
}

// MACD indicator
export interface MACDPoint {
  timestamp: string;
  macd: number;
  signal: number;
  histogram: number;
}

export interface MACDData {
  fastPeriod: number;
  slowPeriod: number;
  signalPeriod: number;
  current: {
    macd: number;
    signal: number;
    histogram: number;
  };
  trend: TrendSignal;
  series: MACDPoint[];
}

// Bollinger Bands
export interface BollingerPoint {
  timestamp: string;
  upper: number;
  middle: number;
  lower: number;
}

export interface BollingerData {
  period: number;
  stdDev: number;
  current: {
    upper: number;
    middle: number;
    lower: number;
    bandwidth: number;
    percentB: number;
  };
  series: BollingerPoint[];
}

// Simple series (SMA, EMA)
export interface SeriesData {
  period: number;
  current: number;
  series: TimeSeriesPoint[];
}

// All indicators combined
export interface TechnicalIndicators {
  symbol: string;
  calculatedAt: string;
  indicators: {
    rsi?: RSIData;
    macd?: MACDData;
    bollinger?: BollingerData;
    sma?: SeriesData;
    ema?: SeriesData;
    atr?: SeriesData;
    obv?: SeriesData;
  };
}

// Fundamental data
export interface Fundamentals {
  symbol: string;
  name: string;
  sector?: string;
  industry?: string;
  marketCap: number;
  peRatio: number | null;
  forwardPE: number | null;
  pegRatio: number | null;
  eps: number | null;
  dividend: number | null;
  dividendYield: number | null;
  beta: number | null;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  averageVolume: number;
  sharesOutstanding: number;
  bookValue: number | null;
  priceToBook: number | null;
}

// Combined stock data for UI
export interface StockData {
  quote: Quote;
  history?: HistoryData;
  technical?: TechnicalIndicators;
  fundamentals?: Fundamentals;
}
