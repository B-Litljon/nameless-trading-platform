import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

/**
 * Hook for authentication actions and state
 */
export function useAuth() {
  const navigate = useNavigate();
  const {
    user,
    isAuthenticated,
    isLoading,
    error,
    login: storeLogin,
    register: storeRegister,
    logout: storeLogout,
    checkAuth,
    clearError,
  } = useAuthStore();

  // Check auth on mount
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = async (email: string, password: string) => {
    const result = await storeLogin(email, password);
    if (result.success) {
      navigate('/');
    }
    return result;
  };

  const register = async (email: string, password: string, name: string) => {
    const result = await storeRegister(email, password, name);
    if (result.success) {
      navigate('/');
    }
    return result;
  };

  const logout = () => {
    storeLogout();
    navigate('/login');
  };

  return {
    user,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout,
    clearError,
  };
}
