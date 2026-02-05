import { Request, Response } from 'express';
import { z } from 'zod';
import { analysisProxyService } from '../services/analysisProxy.service.js';
import { sendSuccess, sendError } from '../utils/result.js';

// Validation schemas
export const symbolParamSchema = z.object({
  symbol: z.string().min(1).max(10).transform((s) => s.toUpperCase()),
});

export const historyQuerySchema = z.object({
  interval: z.enum(['1m', '5m', '15m', '1h', '1d', '1wk', '1mo']).optional(),
  period: z.enum(['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', 'max']).optional(),
  start: z.string().optional(),
  end: z.string().optional(),
});

export const technicalQuerySchema = z.object({
  indicators: z.string().min(1), // comma-separated
  period: z.string().optional(),
  rsi_period: z.coerce.number().int().min(1).max(100).optional(),
  macd_fast: z.coerce.number().int().min(1).max(100).optional(),
  macd_slow: z.coerce.number().int().min(1).max(100).optional(),
  macd_signal: z.coerce.number().int().min(1).max(100).optional(),
  bb_period: z.coerce.number().int().min(1).max(100).optional(),
  bb_std: z.coerce.number().min(0.1).max(5).optional(),
  sma_period: z.coerce.number().int().min(1).max(200).optional(),
  ema_period: z.coerce.number().int().min(1).max(200).optional(),
  atr_period: z.coerce.number().int().min(1).max(100).optional(),
});

export const batchQuotesSchema = z.object({
  symbols: z.array(z.string().min(1).max(10)).min(1).max(50),
});

export const searchQuerySchema = z.object({
  q: z.string().min(1).max(50),
});

/**
 * Get quote for a symbol
 * GET /api/analysis/stock/:symbol/quote
 */
export async function getQuote(req: Request, res: Response): Promise<void> {
  const { symbol } = req.params;
  const result = await analysisProxyService.getQuote(symbol!);

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    const statusCode = result.error.code === 'SYMBOL_NOT_FOUND' ? 404 : 500;
    sendError(res, result.error, statusCode);
  }
}

/**
 * Get historical data
 * GET /api/analysis/stock/:symbol/history
 */
export async function getHistory(req: Request, res: Response): Promise<void> {
  const { symbol } = req.params;
  const { interval, period, start, end } = req.query;

  const result = await analysisProxyService.getHistory(symbol!, {
    interval: interval as string | undefined,
    period: period as string | undefined,
    start: start as string | undefined,
    end: end as string | undefined,
  });

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    const statusCode = result.error.code === 'SYMBOL_NOT_FOUND' ? 404 : 500;
    sendError(res, result.error, statusCode);
  }
}

/**
 * Get technical indicators
 * GET /api/analysis/stock/:symbol/technical
 */
export async function getTechnical(req: Request, res: Response): Promise<void> {
  const { symbol } = req.params;
  const query = req.query as z.infer<typeof technicalQuerySchema>;

  const result = await analysisProxyService.getTechnical(symbol!, {
    indicators: query.indicators,
    period: query.period,
    rsi_period: query.rsi_period,
    macd_fast: query.macd_fast,
    macd_slow: query.macd_slow,
    macd_signal: query.macd_signal,
    bb_period: query.bb_period,
    bb_std: query.bb_std,
    sma_period: query.sma_period,
    ema_period: query.ema_period,
    atr_period: query.atr_period,
  });

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    const statusCode = result.error.code === 'SYMBOL_NOT_FOUND' ? 404 : 500;
    sendError(res, result.error, statusCode);
  }
}

/**
 * Get fundamental data
 * GET /api/analysis/stock/:symbol/fundamental
 */
export async function getFundamental(req: Request, res: Response): Promise<void> {
  const { symbol } = req.params;
  const result = await analysisProxyService.getFundamental(symbol!);

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    const statusCode = result.error.code === 'SYMBOL_NOT_FOUND' ? 404 : 500;
    sendError(res, result.error, statusCode);
  }
}

/**
 * Get batch quotes
 * POST /api/analysis/stock/batch/quotes
 */
export async function getBatchQuotes(req: Request, res: Response): Promise<void> {
  const { symbols } = req.body;
  const result = await analysisProxyService.getBatchQuotes(symbols);

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    sendError(res, result.error, 500);
  }
}

/**
 * Search for symbols
 * GET /api/analysis/stock/search
 */
export async function search(req: Request, res: Response): Promise<void> {
  const { q } = req.query;
  const result = await analysisProxyService.search(q as string);

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    sendError(res, result.error, 500);
  }
}

/**
 * Health check for analysis engine
 * GET /api/analysis/health
 */
export async function healthCheck(_req: Request, res: Response): Promise<void> {
  const result = await analysisProxyService.healthCheck();

  if (result.success) {
    sendSuccess(res, result.data);
  } else {
    sendError(res, result.error, 503);
  }
}
