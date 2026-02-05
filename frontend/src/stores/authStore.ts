import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types/user.types';
import { STORAGE_KEYS } from '@/lib/constants';
import { authService } from '@/services/auth.service';
import type { Result } from '@/types/result.types';
import type { ApiError } from '@/types/api.types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

interface AuthActions {
  login: (email: string, password: string) => Promise<Result<User, ApiError>>;
  register: (email: string, password: string, name: string) => Promise<Result<User, ApiError>>;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  clearError: () => void;
  checkAuth: () => Promise<void>;
}

type AuthStore = AuthState & AuthActions;

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // State
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,

      // Actions
      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        
        const result = await authService.login({ email, password });
        
        if (result.success) {
          set({
            user: result.data.user,
            token: result.data.token,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
          return { success: true, data: result.data.user };
        } else {
          set({
            isLoading: false,
            error: result.error.message,
          });
          return { success: false, error: result.error };
        }
      },

      register: async (email: string, password: string, name: string) => {
        set({ isLoading: true, error: null });
        
        const result = await authService.register({ email, password, name });
        
        if (result.success) {
          set({
            user: result.data.user,
            token: result.data.token,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
          return { success: true, data: result.data.user };
        } else {
          set({
            isLoading: false,
            error: result.error.message,
          });
          return { success: false, error: result.error };
        }
      },

      logout: () => {
        authService.logout();
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: null,
        });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      clearError: () => {
        set({ error: null });
      },

      checkAuth: async () => {
        const { token } = get();
        
        if (!token) {
          set({ isLoading: false, isAuthenticated: false });
          return;
        }

        set({ isLoading: true });
        
        const result = await authService.getCurrentUser();
        
        if (result.success) {
          set({
            user: result.data,
            isAuthenticated: true,
            isLoading: false,
          });
        } else {
          // Token is invalid, clear auth state
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
          });
        }
      },
    }),
    {
      name: STORAGE_KEYS.AUTH_TOKEN,
      partialize: (state) => ({
        token: state.token,
        user: state.user,
      }),
    }
  )
);
