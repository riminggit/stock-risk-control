/**
 * 预警 API
 * CRUD /api/alerts
 */
import { get, post, put, patch, del } from './index';
import type { AlertRule, AlertHistory, AlertType, AlertCondition, ThresholdType } from '@/types';

export interface AlertFilters {
  alert_type?: AlertType;
  stock_code?: string;
  is_enabled?: boolean;
  skip?: number;
  limit?: number;
}

export const alertsApi = {
  // ---- 预警规则 ----
  getRules: (filters?: AlertFilters): Promise<AlertRule[]> =>
    get<AlertRule[]>('/api/alerts', filters as Record<string, unknown>),

  createRule: (data: {
    name: string;
    alert_type: AlertType;
    stock_code?: string;
    stock_name?: string;
    threshold_value: number;
    threshold_type?: ThresholdType;
    condition?: AlertCondition;
    cooldown_minutes?: number;
    notify_browser?: boolean;
    notify_sound?: boolean;
    notify_feishu?: boolean;
    is_enabled?: boolean;
  }): Promise<AlertRule> =>
    post('/api/alerts', data),

  updateRule: (
    id: string,
    data: Partial<{
      name: string;
      threshold_value: number;
      threshold_type: ThresholdType;
      condition: AlertCondition;
      notify_browser: boolean;
      notify_sound: boolean;
      notify_feishu: boolean;
      is_enabled: boolean;
    }>
  ): Promise<AlertRule> =>
    put(`/api/alerts/${id}`, data),

  toggleRule: (id: string): Promise<{ message: string }> =>
    patch(`/api/alerts/${id}/toggle`),

  deleteRule: (id: string): Promise<{ message: string }> =>
    del(`/api/alerts/${id}`),

  // ---- 预警历史 ----
  getHistory: (params?: {
    stock_code?: string;
    alert_type?: AlertType;
    is_read?: boolean;
    skip?: number;
    limit?: number;
  }): Promise<AlertHistory[]> =>
    get<AlertHistory[]>('/api/alerts/history', params as Record<string, unknown>),

  markAsRead: (id: string): Promise<void> =>
    post(`/api/alerts/history/${id}/read`, {}),

  markAllAsRead: (): Promise<{ message: string }> =>
    post('/api/alerts/history/read-all', {}),

  deleteHistory: (id: string): Promise<{ message: string }> =>
    del(`/api/alerts/history/${id}`),

  getUnreadCount: (): Promise<{ count: number }> =>
    get<{ count: number }>('/api/alerts/unread-count'),
};
