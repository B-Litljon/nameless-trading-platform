import axios, { AxiosInstance, AxiosError } from 'axios';
import { env } from '../config/env.js';
import { ok, err, type Result } from '../types/result.types.js';
import type { ApiError, ApiResponse } from '../types/api.types.js';
import { createError } from '../utils/result.js';
import { logger } from '../utils/logger.js';

/**
 * Proxy service for communicating with the Python Analysis Engine
 */
class AnalysisProxyService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: `${env.ANALYSIS_ENGINE_URL}/api/v1`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Forward a GET request to the analysis engine
   */
  async get<T>(
    path: string,
    params?: Record<string, unknown>
  ): Promise<Result<T, ApiError>> {
    try {
      const response = await this.client.get<ApiResponse<T>>(path, { params });
      
      if (response.data.success && response.data.data !== undefined) {
        return ok(response.data.data);
      }

      return err(
        response.data.error ?? createError('INTERNAL_ERROR', 'Unknown error from analysis engine')
      );
    } catch (error) {
      return this.handleError(error);
    }
  }

  /**
   * Forward a POST request to the analysis engine
   */
  async post<T>(
    path: string,
    data?: unknown
  ): Promise<Result<T, ApiError>> {
    try {
      const response = await this.client.post<ApiResponse<T>>(path, data);
      
      if (response.data.success && response.data.data !== undefined) {
        return ok(response.data.data);
      }

      return err(
        response.data.error ?? createError('INTERNAL_ERROR', 'Unknown error from analysis engine')
      );
    } catch (error) {
      return this.handleError(error);
    }
  }

  /**
   * Check health of the analysis engine
   */
  async healthCheck(): Promise<Result<{ status: string; provider: string }, ApiError>> {
    return this.get('/health');
  }

  /**
   * Get quote for a symbol
   */
  async getQuote(symbol: string): Promise<Result<unknown, ApiError>> {
    return this.get(`/stock/${symbol.toUpperCase()}/quote`);
  }

  /**
   * Get historical data
   */
  async getHistory(
    symbol: string,
    params: {
      interval?: string;
      period?: string;
      start?: string;
      end?: string;
    }
  ): Promise<Result<unknown, ApiError>> {
    return this.get(`/stock/${symbol.toUpperCase()}/history`, params);
  }

  /**
   * Get technical indicators
   */
  async getTechnical(
    symbol: string,
    params: {
      indicators: string;
      period?: string;
      rsi_period?: number;
      macd_fast?: number;
      macd_slow?: number;
      macd_signal?: number;
      bb_period?: number;
      bb_std?: number;
      sma_period?: number;
      ema_period?: number;
      atr_period?: number;
    }
  ): Promise<Result<unknown, ApiError>> {
    return this.get(`/stock/${symbol.toUpperCase()}/technical`, params);
  }

  /**
   * Get fundamental data
   */
  async getFundamental(symbol: string): Promise<Result<unknown, ApiError>> {
    return this.get(`/stock/${symbol.toUpperCase()}/fundamental`);
  }

  /**
   * Get batch quotes
   */
  async getBatchQuotes(symbols: string[]): Promise<Result<unknown, ApiError>> {
    return this.post('/stock/batch/quotes', { symbols });
  }

  /**
   * Search for symbols
   */
  async search(query: string): Promise<Result<unknown, ApiError>> {
    return this.get('/stock/search', { q: query });
  }

  /**
   * Handle axios errors
   */
  private handleError<T>(error: unknown): Result<T, ApiError> {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<ApiResponse<T>>;
      
      logger.error('Analysis engine error:', {
        status: axiosError.response?.status,
        message: axiosError.message,
        data: axiosError.response?.data,
      });

      // Forward error from analysis engine
      if (axiosError.response?.data?.error) {
        return err(axiosError.response.data.error);
      }

      // Connection error
      if (axiosError.code === 'ECONNREFUSED') {
        return err(createError('INTERNAL_ERROR', 'Analysis service unavailable'));
      }

      // Timeout
      if (axiosError.code === 'ECONNABORTED') {
        return err(createError('INTERNAL_ERROR', 'Analysis service timeout'));
      }

      // Generic axios error
      return err(
        createError(
          'INTERNAL_ERROR',
          axiosError.response?.statusText ?? 'Analysis service error'
        )
      );
    }

    logger.error('Unknown error in analysis proxy:', error);
    return err(createError('INTERNAL_ERROR', 'Unknown error'));
  }
}

export const analysisProxyService = new AnalysisProxyService();
