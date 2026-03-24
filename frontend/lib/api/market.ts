/**
 * 行情 API
 * GET /api/market/*
 */
import { get } from './index';
import type { MarketIndex, MarketTick } from '@/types';

export const marketApi = {
  getIndex: (): Promise<MarketIndex[]> =>
    get<MarketIndex[]>('/api/market/index'),

  getPrice: (stockCode: string): Promise<MarketTick> =>
    get<MarketTick>(`/api/market/price/${stockCode}`),

  getPrices: (stockCodes: string[]): Promise<Record<string, MarketTick>> =>
    get<Record<string, MarketTick>>('/api/market/prices', { stock_codes: stockCodes.join(',') }),
};
