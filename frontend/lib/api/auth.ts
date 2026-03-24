/**
 * 认证 API
 * POST /api/auth/*
 */
import { axiosInstance } from './index';
import type { User, LoginResponse } from '@/types';

export const authApi = {
  login: async (username: string, password: string): Promise<LoginResponse> => {
    const form = new URLSearchParams();
    form.append('username', username);
    form.append('password', password);
    const { data } = await axiosInstance.post<LoginResponse>(
      '/api/auth/login',
      form.toString(),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );
    return data;
  },

  register: async (params: {
    username: string;
    password: string;
    email?: string;
  }): Promise<{ access_token: string }> => {
    const { data } = await axiosInstance.post('/api/auth/register', params);
    return data;
  },

  getMe: async (): Promise<User> => {
    const { data } = await axiosInstance.get<User>('/api/auth/me');
    return data;
  },

  changePassword: async (params: {
    old_password: string;
    new_password: string;
  }): Promise<{ message: string }> => {
    const { data } = await axiosInstance.post('/api/auth/password/change', params);
    return data;
  },

  listUsers: async (skip = 0, limit = 100): Promise<User[]> => {
    const { data } = await axiosInstance.get<User[]>('/api/auth/users', { params: { skip, limit } });
    return data;
  },
};
