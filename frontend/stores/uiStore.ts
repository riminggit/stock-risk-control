/**
 * UI Store
 * - 主题
 * - 侧边栏折叠
 * - 刷新间隔
 * - 模态框
 * - 通知列表
 */
'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Theme, RefreshInterval, Notification } from '@/types';

interface UIState {
  theme: Theme;
  sidebarCollapsed: boolean;
  refreshInterval: RefreshInterval;
  notifications: Notification[];
  activeModal: string | null;
  modalData: Record<string, unknown> | null;

  setTheme: (theme: Theme) => void;
  toggleSidebar: () => void;
  setRefreshInterval: (interval: RefreshInterval) => void;
  addNotification: (n: Omit<Notification, 'id' | 'created_at'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
  openModal: (id: string, data?: Record<string, unknown>) => void;
  closeModal: () => void;
}

let notifId = 0;

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'dark',
      sidebarCollapsed: false,
      refreshInterval: 10,
      notifications: [],
      activeModal: null,
      modalData: null,

      setTheme: (theme) => {
        set({ theme });
        if (typeof document !== 'undefined') {
          document.documentElement.classList.remove('light', 'dark');
          document.documentElement.classList.add(
            theme === 'system'
              ? window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
              : theme
          );
        }
      },

      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

      setRefreshInterval: (interval) => set({ refreshInterval: interval }),

      addNotification: (n) =>
        set((s) => ({
          notifications: [
            { ...n, id: String(++notifId), created_at: new Date().toISOString() },
            ...s.notifications,
          ].slice(0, 50),
        })),

      removeNotification: (id) =>
        set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),

      clearNotifications: () => set({ notifications: [] }),

      openModal: (id, data) => set({ activeModal: id, modalData: data ?? null }),

      closeModal: () => set({ activeModal: null, modalData: null }),
    }),
    {
      name: 'ui-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        refreshInterval: s.refreshInterval,
      }),
      skipHydration: true,
    }
  )
);
