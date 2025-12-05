import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiService } from '../services/api';

interface User {
  userId: string;
  email: string;
  name: string;
  isAuthenticated: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  confirmRegistration: (email: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      // Only check auth if we have stored tokens
      const storedTokens = localStorage.getItem('auth_tokens');
      if (!storedTokens) {
        setUser(null);
        setLoading(false);
        return;
      }

      const userData = await apiService.getCurrentUser();
      setUser(userData as User);
    } catch (error) {
      console.log('No authenticated user or token expired');
      // Clear invalid tokens
      localStorage.removeItem('auth_tokens');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const result = await apiService.login(email, password);
    if (result.success) {
      await checkAuth();
    } else {
      throw new Error(result.message || 'Login failed');
    }
  };

  const register = async (name: string, email: string, password: string) => {
    const result = await apiService.register(name, email, password);
    if (!result.success) {
      throw new Error(result.message || 'Registration failed');
    }
    return result;
  };

  const confirmRegistration = async (email: string, code: string) => {
    const result = await apiService.confirmRegistration(email, code);
    if (!result.success) {
      throw new Error(result.message || 'Confirmation failed');
    }
    return result;
  };

  const logout = async () => {
    await apiService.logout();
    setUser(null);
  };

  const value: AuthContextType = {
    user,
    loading,
    login,
    register,
    confirmRegistration,
    logout,
    isAuthenticated: !!user?.isAuthenticated,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
