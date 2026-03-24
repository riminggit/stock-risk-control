/**
 * Axios 实例 + 拦截器
 * - JWT 自动注入
 * - 错误消息中文映射
 * - 401 → 跳转登录
 * - 429 → 自动重试
 */
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000';

// ============================================================
// Axios 实例
// ============================================================
export const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

// ============================================================
// 请求拦截器：JWT Token 注入
// ============================================================
axiosInstance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // GET 请求加时间戳防缓存
    if (config.method === 'get') {
      config.params = { ...config.params, _t: Date.now() };
    }
  }
  return config;
});

// ============================================================
// 响应拦截器：统一错误处理
// ============================================================
const ERROR_MAP: Record<number | string, string> = {
  400: '请求参数错误，请检查输入',
  401: '登录已过期，请重新登录',
  403: '没有权限执行此操作',
  404: '请求的资源不存在',
  422: '数据验证失败',
  429: '请求过于频繁，请稍后再试',
  500: '服务器内部错误',
  502: '网关错误，服务暂时不可用',
  503: '服务维护中',
  NETWORK_ERROR: '网络连接失败',
  TIMEOUT: '请求超时',
};

function friendlyMessage(error: AxiosError): string {
  if (!error.response) {
    if (error.code === 'ECONNABORTED') return ERROR_MAP.TIMEOUT;
    return ERROR_MAP.NETWORK_ERROR;
  }
  const { status, data } = error.response;
  const serverMsg = (data as Record<string, unknown>)?.detail
    || (data as Record<string, unknown>)?.message
    || (data as string);
  return (
    (typeof serverMsg === 'string' && serverMsg.length < 100 ? serverMsg : null)
    || ERROR_MAP[status]
    || `请求失败 (${status})`
  );
}

axiosInstance.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const { response, config } = error;

    // 401 → 清除 token + 跳转登录
    if (response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
      }
    }

    // 429 → 等 2s 重试一次
    if (response?.status === 429 && config && !(config as Record<string, unknown>).__retry) {
      (config as Record<string, unknown>).__retry = true;
      await new Promise((r) => setTimeout(r, 2000));
      return axiosInstance(config);
    }

    // 挂载友好消息
    const enhancedError = Object.assign(error, {
      __friendlyMessage: friendlyMessage(error),
    });
    return Promise.reject(enhancedError);
  }
);

// ============================================================
// 便捷方法
// ============================================================
export async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const res = await axiosInstance.get<T>(url, { params });
  return res.data;
}

export async function post<T>(url: string, data?: unknown): Promise<T> {
  const res = await axiosInstance.post<T>(url, data);
  return res.data;
}

export async function put<T>(url: string, data?: unknown): Promise<T> {
  const res = await axiosInstance.put<T>(url, data);
  return res.data;
}

export async function patch<T>(url: string, data?: unknown): Promise<T> {
  const res = await axiosInstance.patch<T>(url, data);
  return res.data;
}

export async function del<T>(url: string): Promise<T> {
  const res = await axiosInstance.delete<T>(url);
  return res.data;
}

/** 构建 WebSocket URL */
export function buildWsUrl(token?: string): string {
  const base = WS_URL.replace('http', 'ws') + '/ws';
  if (token) {
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}token=${token}`;
  }
  return base;
}
