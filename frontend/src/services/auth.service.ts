import { post, get } from './api';
import type { AuthResponse, LoginRequest, RegisterRequest, User } from '@/types/api.types';
import type { Result } from '@/types/result.types';
import type { ApiError } from '@/types/api.types';
import { STORAGE_KEYS } from '@/lib/constants';

class AuthService {
  /**
   * Login with email and password
   */
  async login(credentials: LoginRequest): Promise<Result<AuthResponse, ApiError>> {
    return post<AuthResponse>('/auth/login', credentials);
  }

  /**
   * Register a new user
   */
  async register(data: RegisterRequest): Promise<Result<AuthResponse, ApiError>> {
    return post<AuthResponse>('/auth/register', data);
  }

  /**
   * Get current authenticated user
   */
  async getCurrentUser(): Promise<Result<User, ApiError>> {
    return get<User>('/auth/me');
  }

  /**
   * Refresh the auth token
   */
  async refreshToken(): Promise<Result<AuthResponse, ApiError>> {
    return post<AuthResponse>('/auth/refresh');
  }

  /**
   * Logout - clear local storage
   */
  logout(): void {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
  }

  /**
   * Check if user has a stored token
   */
  hasStoredToken(): boolean {
    const storedData = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!storedData) return false;
    
    try {
      const { state } = JSON.parse(storedData);
      return !!state?.token;
    } catch {
      return false;
    }
  }
}

export const authService = new AuthService();
