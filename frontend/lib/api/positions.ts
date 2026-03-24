/**
 * 持仓 API
 * GET/POST/PUT/DELETE /api/positions
 */
import { get, post, put, patch, del } from './index';
import type { Position, PositionStats } from '@/types';

export interface PositionFilters {
  stock_code?: string;
  strategy?: string;
  is_enabled?: boolean;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  skip?: number;
  limit?: number;
}

export const positionsApi = {
  getAll: (filters?: PositionFilters): Promise<Position[]> =>
    get<Position[]>('/api/positions', filters as Record<string, unknown>),

  getById: (id: string): Promise<Position> =>
    get<Position>(`/api/positions/${id}`),

  create: (data: {
    stock_code: string;
    stock_name: string;
    shares: number;
    cost_price: number;
    current_price?: number;
    target_price?: number;
    stop_loss_price?: number;
    strategy?: string;
  }): Promise<{ id: string; message: string }> =>
    post('/api/positions', data),

  update: (
    id: string,
    data: Partial<{
      cost_price: number;
      current_price: number;
      target_price: number;
      stop_loss_price: number;
      strategy: string;
      is_enabled: boolean;
      notes: string;
    }>
  ): Promise<{ id: string; message: string }> =>
    put(`/api/positions/${id}`, data),

  delete: (id: string): Promise<{ message: string }> =>
    del(`/api/positions/${id}`),

  getStats: (strategy?: string): Promise<PositionStats> =>
    get<PositionStats>('/api/positions/stats', strategy ? { strategy } : undefined),

  batchUpdateTargets: (updates: Array<{
    position_id: string;
    target_price?: number;
    stop_loss_price?: number;
  }>): Promise<{ message: string; updated: number }> =>
    patch('/api/positions/batch/target-prices', { updates }),
};
