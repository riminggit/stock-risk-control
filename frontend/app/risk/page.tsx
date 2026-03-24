'use client';

import { useQuery } from '@tanstack/react-query';
import { riskApi } from '@/lib/api';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/stores';
import { riskStatusColor, fmtChange } from '@/lib/utils';
import type { RiskStatus, RiskRule } from '@/types';

const LEVEL_NAMES: Record<string, string> = {
  ACCOUNT: '账户层',
  STRATEGY: '策略层',
  STOCK: '个股层',
  TRADE: '交易层',
};

const ACTION_LABELS: Record<string, string> = {
  WARN: '⚠️ 警告',
  LOCK_POSITION: '🔒 锁定仓位',
  LOCK_ACCOUNT: '🔴 锁定账户',
};

function LayerCard({ name, layer }: { name: string; layer: RiskStatus['layers']['account'] }) {
  if (!layer) return null;
  return (
    <div className={`p-4 rounded-lg border ${layer.status === 'SAFE' ? 'border-success/30 bg-success/5' : layer.status === 'WARNING' ? 'border-warning/30 bg-warning/5' : 'border-destructive/30 bg-destructive/5'}`}>
      <div className="flex items-center gap-2 mb-2">
        <span className="font-semibold">{name}</span>
        <span className={`text-sm font-bold ${riskStatusColor(layer.status)}`}>
          {layer.status === 'SAFE' ? '✅ 安全' : layer.status === 'WARNING' ? '⚠️ 预警' : '🚨 危险'}
        </span>
      </div>
      {layer.warnings.length > 0 ? (
        <div className="space-y-1">
          {layer.warnings.map((w, i) => (
            <div key={i} className="text-xs text-muted-foreground">
              <span className={riskStatusColor(w.level)}>{w.name}</span>: {w.message}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-xs text-muted-foreground">无异常</div>
      )}
    </div>
  );
}

export default function RiskPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const { data: riskStatus } = useQuery<RiskStatus>({
    queryKey: ['riskStatus'],
    queryFn: () => riskApi.getStatus(),
    enabled: isAuthenticated,
    refetchInterval: 30_000,
  });

  const { data: rules } = useQuery<RiskRule[]>({
    queryKey: ['riskRules'],
    queryFn: () => riskApi.getRules(),
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) return null;

  return (
    <div className="space-y-6">
      {/* 概览 */}
      <div>
        <h1 className="text-2xl font-bold">风控设置</h1>
        <p className="text-sm text-muted-foreground mt-1">四层风控体系 | 账户 / 策略 / 个股 / 交易</p>
      </div>

      {/* 四层风控状态 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <LayerCard name="🅰️ 账户层" layer={riskStatus?.layers?.account} />
        <LayerCard name="📊 策略层" layer={riskStatus?.layers?.strategy} />
        <LayerCard name="🏷️ 个股层" layer={riskStatus?.layers?.stock} />
        <LayerCard name="💹 交易层" layer={riskStatus?.layers?.trade} />
      </div>

      {/* 汇总 */}
      {riskStatus && (
        <div className="bg-card rounded-lg border border-border p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-sm text-muted-foreground">风险等级</div>
              <div className={`text-2xl font-bold ${riskStatusColor(riskStatus.overall_status)}`}>L{riskStatus.risk_level}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">账户本金</div>
              <div className="text-2xl font-bold font-mono-num">¥{(riskStatus.account_capital / 10000).toFixed(1)}万</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">持仓比例</div>
              <div className="text-2xl font-bold font-mono-num">{riskStatus.position_ratio?.toFixed(1)}%</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">日内盈亏</div>
              <div className={`text-2xl font-bold font-mono-num ${riskStatus.daily_pnl && riskStatus.daily_pnl >= 0 ? 'text-stock-up' : 'text-stock-down'}`}>
                {riskStatus.daily_pnl != null ? fmtChange(riskStatus.daily_pnl) : '-'}
              </div>
            </div>
          </div>
          {riskStatus.blocked && (
            <div className="mt-4 p-3 rounded bg-destructive/10 border border-destructive/30 text-destructive text-sm text-center">
              ⛔ {riskStatus.block_reason}
            </div>
          )}
        </div>
      )}

      {/* 风控规则列表 */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold">风控规则 ({rules?.length ?? 0})</h2>
          <Link href="/risk/new" className="px-4 py-1.5 text-sm bg-primary text-primary-foreground rounded hover:opacity-90">
            + 新建规则
          </Link>
        </div>
        {!rules?.length ? (
          <div className="p-8 text-center text-muted-foreground">暂无风控规则</div>
        ) : (
          <div className="divide-y divide-border">
            {rules?.map((rule) => (
              <div key={rule.id} className="p-4 flex items-center justify-between hover:bg-muted/30">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{rule.name}</span>
                    <span className="px-1.5 py-0.5 rounded text-xs bg-muted text-muted-foreground">
                      {LEVEL_NAMES[rule.risk_level] || rule.risk_level}
                    </span>
                    <span className="text-xs">{ACTION_LABELS[rule.action] || rule.action}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{rule.description}</div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <span className={`px-2 py-0.5 rounded text-xs ${rule.is_enabled ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>
                    {rule.is_enabled ? '已启用' : '已禁用'}
                  </span>
                  {rule.trigger_count != null && rule.trigger_count > 0 && (
                    <span className="text-xs text-muted-foreground">触发{rule.trigger_count}次</span>
                  )}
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
