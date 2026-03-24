/**
 * WebSocket Hook
 *
 * 功能：
 * - 自动连接/断开（基于 auth-token 是否存在）
 * - 指数退避自动重连
 * - 30秒心跳保活
 * - 消息 type → handler 分发
 * - 预设 Hook：价格/预警/风控/持仓
 *
 * 使用示例：
 * ```tsx
 * const ws = useWebSocket();
 *
 * useEffect(() => {
 *   const unsub = ws.on('price_update', (data) => { ... });
 *   return unsub;
 * }, [ws]);
 *
 * // 或使用预设 Hooks
 * useWsAlert((data) => toast.warning(data.title));
 * useWsRiskWarning((data) => setRisk(data));
 * ```
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { buildWsUrl } from '@/lib/api';
import type {
  WsMessage,
  WsMessageType,
  WsAlertTriggered,
  WsRiskWarning,
  WsPriceUpdate,
} from '@/types';

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

// ============================================================
// Hook
// ============================================================

export function useWebSocket(options?: UseWebSocketOptions) {
  const {
    autoConnect = true,
    reconnect = true,
    maxReconnectAttempts = 10,
    heartbeatInterval = 30_000,
    onConnected,
    onDisconnected,
    onError,
  } = options ?? {};

  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [lastMessage, setLastMessage] = useState<WsMessage | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectCountRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const handlersRef = useRef<Map<WsMessageType | '*', Set<(data: unknown) => void>>>(new Map());
  const isUnmountedRef = useRef(false);

  const getToken = useCallback(() => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
  }, []);

  // ---- 连接 ----
  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const token = getToken();
    if (!token) { setStatus('disconnected'); return; }

    const ws = new WebSocket(buildWsUrl(token));
    setStatus('connecting');

    ws.onopen = () => {
      if (isUnmountedRef.current) { ws.close(); return; }
      setStatus('connected');
      reconnectCountRef.current = 0;
      onConnected?.();

      heartbeatTimerRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'heartbeat',
            data: {},
            timestamp: new Date().toISOString(),
          }));
        }
      }, heartbeatInterval);
    };

    ws.onmessage = (event) => {
      if (isUnmountedRef.current) return;
      try {
        const msg: WsMessage = JSON.parse(event.data as string);
        setLastMessage(msg);
        const handlers = handlersRef.current.get(msg.type);
        handlers?.forEach((fn) => { try { fn(msg.data); } catch { /* ignore */ } });
        handlersRef.current.get('*')?.forEach((fn) => {
          try { fn(msg); } catch { /* ignore */ }
        });
      } catch { /* ignore */ }
    };

    ws.onerror = () => {
      if (!isUnmountedRef.current) { setStatus('error'); onError?.(new Error('WebSocket error')); }
    };

    ws.onclose = (event) => {
      if (isUnmountedRef.current) return;
      setStatus('disconnected');
      clearInterval(heartbeatTimerRef.current!);
      if (reconnect && event.code !== 1000 && event.code !== 1001) scheduleReconnect();
      onDisconnected?.();
    };

    wsRef.current = ws;
  }, [getToken, heartbeatInterval, maxReconnectAttempts, onConnected, onDisconnected, onError, reconnect]);

  // ---- 指数退避重连 ----
  const scheduleReconnect = useCallback(() => {
    if (isUnmountedRef.current) return;
    if (reconnectCountRef.current >= maxReconnectAttempts) return;
    const delay = Math.min(1000 * 2 ** reconnectCountRef.current, 60_000);
    reconnectCountRef.current += 1;
    reconnectTimerRef.current = setTimeout(() => { if (!isUnmountedRef.current) connect(); }, delay);
  }, [connect, maxReconnectAttempts]);

  // ---- 断开 ----
  const disconnect = useCallback((code = 1000, reason = 'client closed') => {
    reconnectCountRef.current = maxReconnectAttempts;
    clearTimeout(reconnectTimerRef.current!);
    clearInterval(heartbeatTimerRef.current!);
    if (wsRef.current) { wsRef.current.close(code, reason); wsRef.current = null; }
    setStatus('disconnected');
  }, [maxReconnectAttempts]);

  // ---- 发送消息 ----
  const send = useCallback((data: unknown) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return false;
    wsRef.current.send(JSON.stringify(data));
    return true;
  }, []);

  // ---- 注册消息 handler ----
  const on = useCallback(<T = unknown>(type: WsMessageType | '*', handler: (data: T) => void) => {
    if (!handlersRef.current.has(type)) handlersRef.current.set(type, new Set());
    handlersRef.current.get(type)!.add(handler as (data: unknown) => void);
    return () => { handlersRef.current.get(type)?.delete(handler as (data: unknown) => void); };
  }, []);

  // ---- 监听 localStorage 变化 → 自动连接/断开 ----
  useEffect(() => {
    if (!autoConnect) return;
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'auth-storage') {
        if (e.newValue) connect();
        else disconnect(1000, 'logged out');
      }
    };
    if (getToken()) connect();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [autoConnect, connect, disconnect, getToken]);

  // ---- 清理 ----
  useEffect(() => {
    isUnmountedRef.current = false;
    return () => { isUnmountedRef.current = true; disconnect(1000, 'unmount'); };
  }, [disconnect]);

  return { status, lastMessage, connect, disconnect, send, on, isConnected: status === 'connected' };
}

// ============================================================
// Options & Preset Hooks
// ============================================================

export interface UseWebSocketOptions {
  autoConnect?: boolean;
  reconnect?: boolean;
  maxReconnectAttempts?: number;
  heartbeatInterval?: number;
  onConnected?: () => void;
  onDisconnected?: () => void;
  onError?: (error: Error) => void;
}

/** 价格更新监听 */
export function useWsPriceUpdate(handler: (data: WsPriceUpdate) => void) {
  const ws = useWebSocket();
  useEffect(() => {
    const unsub = ws.on('price_update', handler as (data: unknown) => void);
    return unsub;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ws]);
  return ws;
}

/** 预警触发监听 */
export function useWsAlert(handler: (data: WsAlertTriggered) => void) {
  const ws = useWebSocket();
  useEffect(() => {
    const unsub = ws.on('alert_triggered', handler as (data: unknown) => void);
    return unsub;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ws]);
  return ws;
}

/** 风控警告监听 */
export function useWsRiskWarning(handler: (data: WsRiskWarning) => void) {
  const ws = useWebSocket();
  useEffect(() => {
    const unsub = ws.on('risk_warning', handler as (data: unknown) => void);
    return unsub;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ws]);
  return ws;
}
