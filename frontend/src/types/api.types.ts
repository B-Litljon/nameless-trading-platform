/**
 * API response types matching the backend contract
 */

export type ApiErrorCode =
  | 'SYMBOL_NOT_FOUND'
  | 'PROVIDER_ERROR'
  | 'RATE_LIMITED'
  | 'INVALID_PARAMETERS'
  | 'INTERNAL_ERROR'
  | 'UNAUTHORIZED'
  | 'VALIDATION_ERROR';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Auth types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  expiresAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

// Watchlist types
export interface WatchlistItem {
  symbol: string;
  addedAt: string;
  notes?: string;
}

export interface Watchlist {
  id: string;
  userId: string;
  name: string;
  items: WatchlistItem[];
  createdAt: string;
  updatedAt: string;
}
