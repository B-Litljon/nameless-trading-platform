import axios, { AxiosError, AxiosInstance, AxiosResponse } from 'axios';
import { API_BASE_URL, STORAGE_KEYS } from '@/lib/constants';
import type { ApiError, ApiResponse } from '@/types/api.types';
import type { Result } from '@/types/result.types';

/**
 * Create configured Axios instance with interceptors
 */
function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json',
    },
    timeout: 30000, // 30 seconds
  });

  // Request interceptor - attach auth token
  client.interceptors.request.use(
    (config) => {
      const storedData = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (storedData) {
        try {
          const { state } = JSON.parse(storedData);
          if (state?.token) {
            config.headers.Authorization = `Bearer ${state.token}`;
          }
        } catch {
          // Invalid stored data, ignore
        }
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  // Response interceptor - handle errors
  client.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ApiResponse<unknown>>) => {
      if (error.response?.status === 401) {
        // Clear auth state on 401
        localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }
  );

  return client;
}

export const apiClient = createApiClient();

/**
 * Type-safe API wrapper that returns Result type
 */
export async function apiRequest<T>(
  request: Promise<AxiosResponse<ApiResponse<T>>>
): Promise<Result<T, ApiError>> {
  try {
    const response = await request;
    
    if (response.data.success && response.data.data !== undefined) {
      return { success: true, data: response.data.data };
    }
    
    return {
      success: false,
      error: response.data.error ?? {
        code: 'INTERNAL_ERROR',
        message: 'Unknown error occurred',
      },
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<ApiResponse<T>>;
      
      if (axiosError.response?.data?.error) {
        return {
          success: false,
          error: axiosError.response.data.error,
        };
      }
      
      // Network or timeout error
      return {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: axiosError.message || 'Network error',
        },
      };
    }
    
    return {
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    };
  }
}

/**
 * Simple GET request helper
 */
export function get<T>(url: string, params?: Record<string, unknown>) {
  return apiRequest<T>(apiClient.get(url, { params }));
}

/**
 * Simple POST request helper
 */
export function post<T>(url: string, data?: unknown) {
  return apiRequest<T>(apiClient.post(url, data));
}

/**
 * Simple PUT request helper
 */
export function put<T>(url: string, data?: unknown) {
  return apiRequest<T>(apiClient.put(url, data));
}

/**
 * Simple PATCH request helper
 */
export function patch<T>(url: string, data?: unknown) {
  return apiRequest<T>(apiClient.patch(url, data));
}

/**
 * Simple DELETE request helper
 */
export function del<T>(url: string) {
  return apiRequest<T>(apiClient.delete(url));
}
