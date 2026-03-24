/**
 * 交易 API
 * GET/POST/DELETE /api/trades
 */
import { get, post, del } from './index';
import type { Trade, TradeStats, TradeDirection } from '@/types';

export interface TradeFilters {
  stock_code?: string;
  direction?: TradeDirection;
  strategy?: string;
  start_date?: string;
  end_date?: string;
  skip?: number;
  limit?: number;
}

export const tradesApi = {
  getAll: (filters?: TradeFilters): Promise<Trade[]> =>
    get<Trade[]>('/api/trades', filters as Record<string, unknown>),

  getById: (id: string): Promise<Trade> =>
    get<Trade>(`/api/trades/${id}`),

  create: (
    data: {
      position_id?: string;
      stock_code: string;
      stock_name: string;
      direction: TradeDirection;
      price: number;
      shares: number;
      strategy?: string;
      trade_time?: string;
      notes?: string;
    },
    checkRisk = true
  ): Promise<Trade> =>
    post('/api/trades', { ...data, check_risk: checkRisk }),

  getStats: (
    period: 'day' | 'week' | 'month' | 'year' = 'month',
    params?: { start_date?: string; end_date?: string; strategy?: string }
  ): Promise<TradeStats> =>
    get<TradeStats>('/api/trades/stats', { period, ...params }),

  delete: (id: string): Promise<{ message: string }> =>
    del(`/api/trades/${id}`),
};
