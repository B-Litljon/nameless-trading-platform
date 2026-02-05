/**
 * Application constants
 */

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3000';

// Time intervals for charts
export const INTERVALS = [
  { value: '1m', label: '1m' },
  { value: '5m', label: '5m' },
  { value: '15m', label: '15m' },
  { value: '1h', label: '1H' },
  { value: '1d', label: '1D' },
  { value: '1wk', label: '1W' },
  { value: '1mo', label: '1M' },
] as const;

// Time periods for historical data
export const PERIODS = [
  { value: '1d', label: '1D' },
  { value: '5d', label: '5D' },
  { value: '1mo', label: '1M' },
  { value: '3mo', label: '3M' },
  { value: '6mo', label: '6M' },
  { value: '1y', label: '1Y' },
  { value: '2y', label: '2Y' },
  { value: '5y', label: '5Y' },
  { value: 'max', label: 'MAX' },
] as const;

// Available technical indicators
export const INDICATORS = [
  { value: 'rsi', label: 'RSI', description: 'Relative Strength Index' },
  { value: 'macd', label: 'MACD', description: 'Moving Average Convergence Divergence' },
  { value: 'bollinger', label: 'BB', description: 'Bollinger Bands' },
  { value: 'sma', label: 'SMA', description: 'Simple Moving Average' },
  { value: 'ema', label: 'EMA', description: 'Exponential Moving Average' },
  { value: 'atr', label: 'ATR', description: 'Average True Range' },
  { value: 'obv', label: 'OBV', description: 'On-Balance Volume' },
] as const;

// Default indicator parameters
export const DEFAULT_RSI_PERIOD = 14;
export const DEFAULT_MACD_FAST = 12;
export const DEFAULT_MACD_SLOW = 26;
export const DEFAULT_MACD_SIGNAL = 9;
export const DEFAULT_BB_PERIOD = 20;
export const DEFAULT_BB_STD = 2;

// RSI thresholds
export const RSI_OVERSOLD = 30;
export const RSI_OVERBOUGHT = 70;

// Local storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'nexus_auth_token',
  USER: 'nexus_user',
  THEME: 'nexus_theme',
  PREFERENCES: 'nexus_preferences',
} as const;

// Query keys for React Query / data fetching
export const QUERY_KEYS = {
  QUOTE: 'quote',
  HISTORY: 'history',
  TECHNICAL: 'technical',
  FUNDAMENTALS: 'fundamentals',
  WATCHLIST: 'watchlist',
  USER: 'user',
} as const;

// Refresh intervals (in ms)
export const REFRESH_INTERVALS = {
  QUOTE: 5000, // 5 seconds during market hours
  WATCHLIST: 10000, // 10 seconds
  TECHNICAL: 60000, // 1 minute
} as const;

// Chart colors
export const CHART_COLORS = {
  bullish: '#22c55e',
  bearish: '#ef4444',
  volume: '#6366f1',
  grid: '#374151',
  text: '#9ca3af',
  crosshair: '#6b7280',
  sma: '#f59e0b',
  ema: '#8b5cf6',
  bollingerUpper: '#60a5fa',
  bollingerLower: '#60a5fa',
  bollingerMiddle: '#f97316',
} as const;
