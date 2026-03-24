import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth API
export const authApi = {
  login: (username: string, password: string) =>
    api.post('/api/auth/login', new URLSearchParams({ username, password }), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }),
  register: (data: { username: string; password: string; email?: string }) =>
    api.post('/api/auth/register', data),
  getMe: () => api.get('/api/auth/me'),
};

// Positions API
export const positionsApi = {
  getAll: (params?: { stock_code?: string; strategy?: string }) =>
    api.get('/api/positions', { params }),
  create: (data: any) => api.post('/api/positions', data),
  update: (id: string, data: any) => api.put(`/api/positions/${id}`, data),
  delete: (id: string) => api.delete(`/api/positions/${id}`),
  getStats: () => api.get('/api/positions/stats'),
};

// Trades API
export const tradesApi = {
  getAll: (params?: { stock_code?: string; direction?: string }) =>
    api.get('/api/trades', { params }),
  create: (data: any) => api.post('/api/trades', data),
  getStats: () => api.get('/api/trades/stats'),
};

// Alerts API
export const alertsApi = {
  getAll: () => api.get('/api/alerts'),
  create: (data: any) => api.post('/api/alerts', data),
  update: (id: string, data: any) => api.put(`/api/alerts/${id}`, data),
  delete: (id: string) => api.delete(`/api/alerts/${id}`),
};

// Risk API
export const riskApi = {
  getRules: () => api.get('/api/risk/rules'),
  createRule: (data: any) => api.post('/api/risk/rules', data),
  getStatus: () => api.get('/api/risk/status'),
};

// Market API
export const marketApi = {
  getIndex: () => api.get('/api/market/index'),
  getPrice: (code: string) => api.get(`/api/market/price/${code}`),
};
