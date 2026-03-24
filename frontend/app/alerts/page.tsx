'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { alertsApi } from '@/lib/api';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore, useAlertStore } from '@/stores';
import { fmtTime, fmtRelative } from '@/lib/utils';
import { toast } from 'sonner';
import type { AlertHistory } from '@/types';

const ALERT_TYPE_LABELS: Record<string, string> = {
  PRICE_UP: '📈 价格突破',
  PRICE_DOWN: '📉 价格跌破',
  PROFIT_TARGET: '🎯 止盈触发',
  LOSS_STOP: '🛑 止损触发',
  CHANGE_RATE: '⚡ 涨跌幅异动',
  VOLUME_SPIKE: '📊 量能异动',
  RISK_LEVEL: '🛡️ 风控预警',
  CIRCUIT_BREAKER: '🔴 熔断警告',
};

const LEVEL_COLORS: Record<string, string> = {
  INFO: 'text-primary bg-primary/10',
  WARNING: 'text-warning bg-warning/10',
  DANGER: 'text-destructive bg-destructive/10',
};

export default function AlertsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { unreadCount, decrementUnread } = useAlertStore();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const { data: rules, isLoading: rulesLoading } = useQuery({
    queryKey: ['alertRules'],
    queryFn: () => alertsApi.getRules(),
    enabled: isAuthenticated,
  });

  const { data: history, isLoading: historyLoading } = useQuery<AlertHistory[]>({
    queryKey: ['alertHistory'],
    queryFn: () => alertsApi.getHistory(),
    enabled: isAuthenticated,
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => alertsApi.toggleRule(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['alertRules'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => alertsApi.deleteRule(id),
    onSuccess: () => {
      toast.success('删除成功');
      queryClient.invalidateQueries({ queryKey: ['alertRules'] });
    },
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => alertsApi.markAsRead(id),
    onSuccess: () => {
      decrementUnread();
      queryClient.invalidateQueries({ queryKey: ['alertHistory'] });
    },
  });

  if (!isAuthenticated) return null;

  return (
    <div className="space-y-6">
      {/* 顶部 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">预警规则</h1>
          <p className="text-sm text-muted-foreground mt-1">配置价格/涨跌幅/风控预警规则</p>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <button
              onClick={() => alertsApi.markAllAsRead().then(() => { queryClient.invalidateQueries({ queryKey: ['alertHistory'] }); toast.success('已全部标为已读'); })}
              className="px-3 py-1.5 text-sm rounded border border-border hover:bg-muted transition-colors"
            >
              全部已读 {unreadCount > 0 && <span className="ml-1 text-destructive">({unreadCount})</span>}
            </button>
          )}
          <Link href="/alerts/new" className="px-4 py-1.5 text-sm bg-primary text-primary-foreground rounded hover:opacity-90">
            + 新建规则
          </Link>
        </div>
      </div>

      {/* 预警规则列表 */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="p-4 border-b border-border">
          <h2 className="font-semibold">预警规则 ({rules?.length ?? 0})</h2>
        </div>
        {rulesLoading ? (
          <div className="p-8 text-center text-muted-foreground">加载中...</div>
        ) : !rules?.length ? (
          <div className="p-8 text-center text-muted-foreground">暂无预警规则</div>
        ) : (
          <div className="divide-y divide-border">
            {rules?.map((rule) => (
              <div key={rule.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{rule.name}</span>
                    <span className="text-xs text-muted-foreground">{ALERT_TYPE_LABELS[rule.alert_type] || rule.alert_type}</span>
                    {rule.stock_code && (
                      <span className="text-xs text-muted-foreground">· {rule.stock_name} ({rule.stock_code})</span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    阈值: {rule.threshold_value} | 条件: {rule.condition} | 冷却: {rule.cooldown_minutes}min
                  </div>
                </div>
                <div className="flex items-center gap-3 ml-4">
                  <span className={`px-2 py-0.5 rounded text-xs ${rule.is_enabled ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>
                    {rule.is_enabled ? '已启用' : '已禁用'}
                  </span>
                  {rule.trigger_count && rule.trigger_count > 0 && (
                    <span className="text-xs text-muted-foreground">触发{rule.trigger_count}次</span>
                  )}
                  <button
                    onClick={() => toggleMutation.mutate(rule.id)}
                    className="text-xs px-2 py-1 rounded border border-border hover:bg-muted"
                  >
                    {rule.is_enabled ? '禁用' : '启用'}
                  </button>
                  <button
                    onClick={() => deleteMutation.mutate(rule.id)}
                    className="text-xs px-2 py-1 rounded border border-destructive/30 text-destructive hover:bg-destructive/10"
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 预警历史 */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="p-4 border-b border-border">
          <h2 className="font-semibold">预警历史</h2>
        </div>
        {historyLoading ? (
          <div className="p-8 text-center text-muted-foreground">加载中...</div>
        ) : !history?.length ? (
          <div className="p-8 text-center text-muted-foreground">暂无预警历史</div>
        ) : (
          <div className="divide-y divide-border max-h-96 overflow-y-auto">
            {history?.slice(0, 20).map((h: AlertHistory) => (
              <div key={h.id} className="p-4 flex items-start gap-3 hover:bg-muted/30 transition-colors">
                <span className={`mt-0.5 px-2 py-0.5 rounded text-xs shrink-0 ${LEVEL_COLORS[h.level] || LEVEL_COLORS.INFO}`}>
                  {h.level}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm">{h.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{h.message}</div>
                  {h.stock_code && (
                    <div className="text-xs text-muted-foreground mt-0.5">{h.stock_name} ({h.stock_code})</div>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-muted-foreground">{fmtRelative(h.triggered_at)}</div>
                  <div className="text-xs text-muted-foreground">{fmtTime(h.triggered_at)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 导航 */}
      <div className="flex gap-2">
        {['/positions', '/trades', '/alerts', '/risk'].map((href) => (
          <Link key={href} href={href} className="px-4 py-2 rounded text-sm bg-secondary hover:bg-secondary/80 transition-colors">
            {href === '/positions' ? '📈 持仓' : href === '/trades' ? '💹 交易' : href === '/alerts' ? '🔔 预警' : '🛡️ 风控'}
          </Link>
        ))}
      </div>
    </div>
  );
}
