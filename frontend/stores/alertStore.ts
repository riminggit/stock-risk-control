/**
 * 预警 Store
 * - 预警规则
 * - 预警历史
 * - 未读计数（WebSocket 实时更新）
 */
'use client';

import { create } from 'zustand';
import { alertsApi } from '@/lib/api/alerts';
import type { AlertRule, AlertHistory } from '@/types';

interface AlertState {
  rules: AlertRule[];
  history: AlertHistory[];
  unreadCount: number;
  isLoadingRules: boolean;
  isLoadingHistory: boolean;
  error: string | null;

  fetchRules: () => Promise<void>;
  fetchHistory: (params?: Parameters<typeof alertsApi.getHistory>[0]) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  addRule: (rule: AlertRule) => void;
  updateRuleFromWs: (rule: AlertRule) => void;
  addHistoryFromWs: (alert: AlertHistory) => void;
  incrementUnread: () => void;
  decrementUnread: (count?: number) => void;
  clearError: () => void;
}

export const useAlertStore = create<AlertState>()((set, get) => ({
  rules: [],
  history: [],
  unreadCount: 0,
  isLoadingRules: false,
  isLoadingHistory: false,
  error: null,

  fetchRules: async () => {
    set({ isLoadingRules: true, error: null });
    try {
      const rules = await alertsApi.getRules();
      set({ rules, isLoadingRules: false });
    } catch (err) {
      set({
        isLoadingRules: false,
        error: (err as { __friendlyMessage?: string }).__friendlyMessage || '获取预警规则失败',
      });
    }
  },

  fetchHistory: async (params) => {
    set({ isLoadingHistory: true, error: null });
    try {
      const history = await alertsApi.getHistory(params);
      set({ history, isLoadingHistory: false });
    } catch (err) {
      set({
        isLoadingHistory: false,
        error: (err as { __friendlyMessage?: string }).__friendlyMessage || '获取预警历史失败',
      });
    }
  },

  fetchUnreadCount: async () => {
    try {
      const { count } = await alertsApi.getUnreadCount();
      set({ unreadCount: count });
    } catch { /* silent */ }
  },

  addRule: (rule) => set((s) => ({ rules: [rule, ...s.rules] })),

  updateRuleFromWs: (rule) =>
    set((s) => ({ rules: s.rules.map((r) => (r.id === rule.id ? rule : r)) })),

  /** WebSocket 新预警 → 追加历史 + 未读计数 */
  addHistoryFromWs: (alert) =>
    set((s) => ({
      history: [alert, ...s.history].slice(0, 100),
      unreadCount: s.unreadCount + 1,
    })),

  incrementUnread: () => set((s) => ({ unreadCount: s.unreadCount + 1 })),

  decrementUnread: (count = 1) =>
    set((s) => ({ unreadCount: Math.max(0, s.unreadCount - count) })),

  clearError: () => set({ error: null }),
}));
