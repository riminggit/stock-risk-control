'use client';

import { useQuery } from '@tanstack/react-query';
import { positionsApi, tradesApi, riskApi } from '@/lib/api';
import { useAuthStore } from '@/stores';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { fmtPnL, fmtChange, stockColor, riskStatusColor } from '@/lib/utils';
import type { PositionStats, RiskStatus } from '@/types';

function StatusCard({ label, value, color, sub }: { label: string; value: string; color?: string; sub?: string }) {
  return (
    <div className="p-4 bg-card rounded-lg border border-border">
      <div className="text-sm text-muted-foreground mb-1">{label}</div>
      <div className={`text-2xl font-bold font-mono-num ${color || ''}`}>{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}

export default function PositionsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const { data: positions } = useQuery({
    queryKey: ['positions'],
    queryFn: () => positionsApi.getAll(),
    enabled: isAuthenticated,
  });

  const { data: stats } = useQuery<PositionStats>({
    queryKey: ['positionStats'],
    queryFn: () => positionsApi.getStats(),
    enabled: isAuthenticated,
  });

  const { data: riskStatus } = useQuery<RiskStatus>({
    queryKey: ['riskStatus'],
    queryFn: () => riskApi.getStatus(),
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) return null;

  return (
    <div className="space-y-6">
      {/* 统计卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatusCard
          label="总持仓"
          value={String(stats?.total_positions ?? 0)}
          sub="只"
        />
        <StatusCard
          label="持仓市值"
          value={fmtPnL(stats?.total_value ?? 0).replace('+', '')}
          sub="元"
        />
        <StatusCard
          label="总盈亏"
          value={fmtPnL(stats?.total_profit_loss ?? 0)}
          color={stockColor(stats?.total_profit_loss ?? 0)}
        />
        <StatusCard
          label="盈亏比例"
          value={fmtChange(stats?.profit_loss_ratio ?? 0)}
          color={stockColor(stats?.profit_loss_ratio ?? 0)}
        />
      </div>

      {/* 风控状态 */}
      {riskStatus && (
        <div className={`p-4 rounded-lg border-2 ${riskStatus.overall_status === 'SAFE' ? 'border-success/30 bg-success/5' : riskStatus.overall_status === 'WARNING' ? 'border-warning/30 bg-warning/5' : 'border-destructive/30 bg-destructive/5'}`}>
          <div className="flex items-center gap-3">
            <span className={`text-2xl font-bold ${riskStatusColor(riskStatus.overall_status)}`}>
              {riskStatus.overall_status === 'SAFE' ? '✅ 安全' : riskStatus.overall_status === 'WARNING' ? '⚠️ 预警' : '🚨 危险'}
            </span>
            <span className="text-muted-foreground">风险等级 L{riskStatus.risk_level} | 仓位 {riskStatus.position_ratio?.toFixed(1)}%</span>
          </div>
          {riskStatus.blocked && (
            <div className="mt-2 text-destructive text-sm">⛔ 账户已锁定：{riskStatus.block_reason}</div>
          )}
        </div>
      )}

      {/* 持仓明细 */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold">持仓明细</h2>
          <Link href="/positions/new" className="text-sm px-3 py-1.5 bg-primary text-primary-foreground rounded hover:opacity-90">
            + 添加持仓
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr className="text-left text-muted-foreground">
                <th className="p-3">股票</th>
                <th className="p-3 text-right">持仓</th>
                <th className="p-3 text-right">成本</th>
                <th className="p-3 text-right">现价</th>
                <th className="p-3 text-right">浮动盈亏</th>
                <th className="p-3 text-right">盈亏%</th>
                <th className="p-3 text-center">策略</th>
                <th className="p-3 text-center">止损价</th>
              </tr>
            </thead>
            <tbody className="table-striped">
              {(!positions || positions.length === 0) && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    暂无持仓，<Link href="/positions/new" className="text-primary hover:underline">添加第一只</Link>
                  </td>
                </tr>
              )}
              {positions?.map((pos) => {
                const pl = pos.profit_loss ?? 0;
                const plRatio = pos.profit_loss_ratio ?? 0;
                return (
                  <tr key={pos.id} className="border-t border-border hover:bg-muted/30 transition-colors">
                    <td className="p-3">
                      <div className="font-medium">{pos.stock_name}</div>
                      <div className="text-xs text-muted-foreground">{pos.stock_code}</div>
                    </td>
                    <td className="p-3 text-right font-mono-num">{pos.shares}</td>
                    <td className="p-3 text-right font-mono-num">¥{pos.cost_price}</td>
                    <td className="p-3 text-right font-mono-num">¥{pos.current_price ?? '-'}</td>
                    <td className={`p-3 text-right font-mono-num font-medium ${stockColor(pl)}`}>
                      {fmtPnL(pl)}
                    </td>
                    <td className={`p-3 text-right font-mono-num ${stockColor(plRatio)}`}>
                      {fmtChange(plRatio)}
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-xs ${
                        pos.strategy === '妖股' || pos.strategy === '地天板'
                          ? 'bg-destructive/10 text-destructive'
                          : 'bg-primary/10 text-primary'
                      }`}>
                        {pos.strategy || '稳健'}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono-num text-muted-foreground">
                      {pos.stop_loss_price ? `¥${pos.stop_loss_price}` : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 导航 */}
      <div className="flex gap-2">
        {['/positions', '/trades', '/alerts', '/risk'].map((href) => (
          <Link
            key={href}
            href={href}
            className="px-4 py-2 rounded text-sm bg-secondary hover:bg-secondary/80 transition-colors"
          >
            {href === '/positions' ? '📈 持仓' : href === '/trades' ? '💹 交易' : href === '/alerts' ? '🔔 预警' : '🛡️ 风控'}
          </Link>
        ))}
      </div>
    </div>
  );
}
