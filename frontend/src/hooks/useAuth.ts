import { useState, useCallback } from 'react';
import api from '../api/client';
import { User, AuthResponse } from '../types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(() => {
    const s = localStorage.getItem('user');
    return s ? JSON.parse(s) : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true); setError('');
    try {
      const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      return true;
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Login failed');
      return false;
    } finally { setLoading(false); }
  }, []);

  const register = useCallback(async (email: string, name: string, password: string, invite_token: string, phone?: string) => {
    setLoading(true); setError('');
    try {
      const { data } = await api.post<AuthResponse>('/auth/register', { email, name, password, invite_token, phone });
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      return true;
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Registration failed');
      return false;
    } finally { setLoading(false); }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  const isAuthenticated = !!user && !!localStorage.getItem('token');

  return { user, login, register, logout, loading, error, isAuthenticated };
}
