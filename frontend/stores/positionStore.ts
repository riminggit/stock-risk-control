/**
 * 持仓 Store
 * - 持仓列表 + 统计
 * - WebSocket 实时更新
 * - 选中持仓
 */
'use client';

import { create } from 'zustand';
import { positionsApi } from '@/lib/api/positions';
import type { Position, PositionStats } from '@/types';

interface PositionState {
  positions: Position[];
  selectedPosition: Position | null;
  stats: PositionStats | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;

  fetchPositions: (filters?: Parameters<typeof positionsApi.getAll>[0]) => Promise<void>;
  fetchStats: (strategy?: string) => Promise<void>;
  selectPosition: (p: Position | null) => void;
  updatePositionFromWs: (updated: Position) => void;
  removePositionFromWs: (positionId: string) => void;
  addPositionFromWs: (position: Position) => void;
  clearError: () => void;
}

export const usePositionStore = create<PositionState>()((set, get) => ({
  positions: [],
  selectedPosition: null,
  stats: null,
  isLoading: false,
  error: null,
  lastUpdated: null,

  fetchPositions: async (filters) => {
    set({ isLoading: true, error: null });
    try {
      const positions = await positionsApi.getAll(filters);
      set({ positions, isLoading: false, lastUpdated: new Date().toISOString() });
    } catch (err) {
      set({
        isLoading: false,
        error: (err as { __friendlyMessage?: string }).__friendlyMessage || '获取持仓失败',
      });
    }
  },

  fetchStats: async (strategy) => {
    try {
      const stats = await positionsApi.getStats(strategy);
      set({ stats });
    } catch (err) {
      console.error('[positionStore] fetchStats failed', err);
    }
  },

  selectPosition: (p) => set({ selectedPosition: p }),

  /** WebSocket 更新持仓 */
  updatePositionFromWs: (updated) => {
    set((state) => ({
      positions: state.positions.map((p) => p.id === updated.id ? { ...p, ...updated } : p),
      selectedPosition:
        state.selectedPosition?.id === updated.id
          ? { ...state.selectedPosition, ...updated }
          : state.selectedPosition,
    }));
  },

  /** WebSocket 删除持仓 */
  removePositionFromWs: (positionId) => {
    set((state) => ({
      positions: state.positions.filter((p) => p.id !== positionId),
      selectedPosition:
        state.selectedPosition?.id === positionId ? null : state.selectedPosition,
    }));
  },

  /** WebSocket 新增持仓 */
  addPositionFromWs: (position) => {
    set((state) => {
      if (state.positions.some((p) => p.id === position.id)) return state;
      return { positions: [position, ...state.positions] };
    });
  },

  clearError: () => set({ error: null }),
}));
