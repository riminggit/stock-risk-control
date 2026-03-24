/**
 * 认证 Store
 * - 登录/注册/登出
 * - Token 持久化
 * - 自动认证检查
 */
'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { authApi } from '@/lib/api/auth';
import type { User, LoginResponse } from '@/types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, email?: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (username: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const res: LoginResponse = await authApi.login(username, password);
          localStorage.setItem('token', res.access_token);
          set({
            user: res.user,
            token: res.access_token,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (err) {
          const msg = (err as { __friendlyMessage?: string }).__friendlyMessage
            || (err as Error).message || '登录失败';
          set({ isLoading: false, error: msg });
          throw err;
        }
      },

      register: async (username: string, password: string, email?: string) => {
        set({ isLoading: true, error: null });
        try {
          await authApi.register({ username, password, email });
          await get().login(username, password);
        } catch (err) {
          const msg = (err as { __friendlyMessage?: string }).__friendlyMessage
            || (err as Error).message || '注册失败';
          set({ isLoading: false, error: msg });
          throw err;
        }
      },

      logout: () => {
        localStorage.removeItem('token');
        set({ user: null, token: null, isAuthenticated: false });
      },

      checkAuth: async () => {
        const token = localStorage.getItem('token');
        if (!token) {
          set({ isAuthenticated: false, user: null, token: null });
          return;
        }
        try {
          const user = await authApi.getMe();
          set({ user, token, isAuthenticated: true });
        } catch {
          localStorage.removeItem('token');
          set({ user: null, token: null, isAuthenticated: false });
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ token: state.token }),
      skipHydration: true,
    }
  )
);
