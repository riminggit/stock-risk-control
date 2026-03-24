/**
 * 全局 Provider
 * - React Query（数据缓存 + 自动刷新）
 * - Sonner Toaster（Toast 通知）
 * - WebSocket（全局实时连接 + 消息监听）
 * - 水合处理（避免 SSR 闪烁）
 */
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { Toaster } from 'sonner';
import { useAuthStore, useAlertStore } from '@/stores';
import { useWebSocket } from '@/hooks/useWebSocket';
import type { WsAlertTriggered, WsRiskWarning, WsPriceUpdate } from '@/types';

function GlobalWebSocketProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  const { addHistoryFromWs, incrementUnread } = useAlertStore();

  const ws = useWebSocket({
    autoConnect: true,
    reconnect: true,
    maxReconnectAttempts: 10,
    heartbeatInterval: 30_000,
    onConnected: () => console.log('[WS] Connected'),
    onDisconnected: () => console.log('[WS] Disconnected'),
    onError: (e) => console.error('[WS] Error', e),
  });

  // 预警触发 → 追加历史 + 未读 + Toast
  useEffect(() => {
    const unsub = ws.on<WsAlertTriggered>('alert_triggered', (data) => {
      incrementUnread();
      addHistoryFromWs({
        id: data.alert_id || crypto.randomUUID(),
        user_id: '',
        alert_type: data.alert_type,
        alert_name: data.title,
        stock_code: data.stock_code,
        stock_name: data.stock_name,
        title: data.title,
        message: data.message,
        level: data.level as 'INFO' | 'WARNING' | 'DANGER',
        current_value: data.current_value,
        threshold_value: data.threshold_value,
        triggered_at: new Date().toISOString(),
      });
    });
    return unsub;
  }, [ws, addHistoryFromWs, incrementUnread]);

  // 风控警告
  useEffect(() => {
    const unsub = ws.on<WsRiskWarning>('risk_warning', (data) => {
      if (data.overall_status === 'DANGER') {
        console.warn('[WS] Risk danger:', data);
      }
    });
    return unsub;
  }, [ws]);

  // 价格更新（可注入到 positionStore 实时价格）
  useEffect(() => {
    const unsub = ws.on<WsPriceUpdate>('price_update', (data) => {
      // 后续由 positionStore 处理
    });
    return unsub;
  }, [ws]);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            gcTime: 5 * 60 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
          mutations: { retry: 0 },
        },
      })
  );

  // SSR 水合：等待客户端挂载完成
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <GlobalWebSocketProvider>
        {children}
      </GlobalWebSocketProvider>

      <Toaster
        position="top-right"
        richColors
        expand={false}
        closeButton
        toastOptions={{
          duration: 4000,
          style: {
            background: 'hsl(var(--card))',
            color: 'hsl(var(--card-foreground))',
            border: '1px solid hsl(var(--border))',
          },
        }}
      />
    </QueryClientProvider>
  );
}
