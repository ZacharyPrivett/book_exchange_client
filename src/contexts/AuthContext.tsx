import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import type { User, LoginRequest, AuthResponse, RegisterRequest } from '../types/auth';
import { authService } from '../services/authService';
import { legalService } from '../services/legalService';
import api from '../services/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  handleOAuthCallback: (accessToken: string, refreshToken: string) => Promise<User>;
  updateUser: (changes: Partial<User>) => void;
  /** False until the signed-in user's Terms/Privacy acceptance has been checked with the server. */
  legalLoaded: boolean;
  /** True when the user hasn't accepted the current Terms of Service and Privacy Policy. */
  needsLegalAcceptance: boolean;
  markLegalAccepted: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  // Kept per user id so a different sign-in never reuses the previous user's result.
  const [legal, setLegal] = useState<{ userId: string; needsAcceptance: boolean } | null>(null);
  useEffect(() => {
    // Restore user from localStorage on mount
    const token = localStorage.getItem('accessToken');
    const userString = localStorage.getItem('user');
    
    if (token && userString) {
      try {
        const stored = JSON.parse(userString);
        // Sessions started by Google/Microsoft sign-in before userId was mapped stored the profile DTO, which uses `id`.
        const userData: User = { ...stored, userId: stored.userId ?? stored.id };
        if (!stored.userId) {
          localStorage.setItem('user', JSON.stringify(userData));
        }
        setUser(userData);
      } catch (error) {
        // If parsing fails, clear invalid data
        localStorage.removeItem('user');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
      }
    }
    
    setLoading(false);
  }, []);

  // Helper to handle auth response (login/register)
  const handleAuthResponse = (response: AuthResponse) => {
    const userData: User = {
      userId: response.userId,
      email: response.email,
      displayName: response.displayName,
      roles: response.roles,
    };
    
    // Store tokens and user data
    localStorage.setItem('accessToken', response.accessToken);
    localStorage.setItem('refreshToken', response.refreshToken);
    localStorage.setItem('user', JSON.stringify(userData));
    
    // Set user state
    setUser(userData);
  };

  const login = async (credentials: LoginRequest) => {
    const response = await authService.login(credentials);
    handleAuthResponse(response);
  };

  const register = async (data: RegisterRequest) => {
    const response = await authService.register(data);
    handleAuthResponse(response);
  };

  const logout = () => {
    authService.logout();
    localStorage.removeItem('user');
    setUser(null);
  };

  const handleOAuthCallback = async (accessToken: string, refreshToken: string): Promise<User> => {
    try {
      // Store tokens first so the shared `api` client's request interceptor
      // (and its 401 refresh-retry logic) can pick them up automatically.
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);

      // Fetch user profile from the backend
      const response = await api.get('/users/me');
      // /users/me returns the profile DTO (`id`), while the rest of the app uses `userId`.
      const userData: User = {
        userId: response.data.id,
        email: response.data.email,
        displayName: response.data.displayName,
        roles: response.data.roles,
        // OAuth sign-ins don't collect age, so a missing age means setup is still needed.
        needsAccountSetup: !response.data.age,
      };
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      return userData;
    } catch (error) {
      console.error('OAuth callback error:', error);
      throw error;
    }
  };

  // Memoized so pages can safely list it as an effect dependency.
  const updateUser = useCallback((changes: Partial<User>) => {
    setUser((current) => {
      if (!current) return current;
      const updated = { ...current, ...changes };
      localStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const userId = user?.userId;
  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    legalService
      .getStatus()
      .then((status) => {
        if (!cancelled) setLegal({ userId, needsAcceptance: status.needsAcceptance });
      })
      // The server still records every acceptance, so a failed check shouldn't lock the user out.
      .catch(() => {
        if (!cancelled) setLegal({ userId, needsAcceptance: false });
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const legalLoaded = !!userId && legal?.userId === userId;
  const needsLegalAcceptance = legalLoaded && !!legal?.needsAcceptance;
  const markLegalAccepted = useCallback(() => {
    if (userId) setLegal({ userId, needsAcceptance: false });
  }, [userId]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user,
        handleOAuthCallback,
        updateUser,
        legalLoaded,
        needsLegalAcceptance,
        markLegalAccepted,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};