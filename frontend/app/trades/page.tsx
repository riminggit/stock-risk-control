'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { tradesApi } from '@/lib/api';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/stores';
import { fmtPnL, fmtChange, fmtDate, fmtTime, stockColor } from '@/lib/utils';
import type { TradeStats } from '@/types';

export default function TradesPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'year'>('month');

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const { data: trades } = useQuery({
    queryKey: ['trades', period],
    queryFn: () => tradesApi.getAll(),
    enabled: isAuthenticated,
  });

  const { data: stats } = useQuery<TradeStats>({
    queryKey: ['tradeStats', period],
    queryFn: () => tradesApi.getStats(period),
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) return null;

  return (
    <div className="space-y-6">
      {/* 顶部 */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">交易记录</h1>
        <div className="flex gap-1 bg-muted p-1 rounded-lg">
          {(['day', 'week', 'month', 'year'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 rounded text-sm transition-colors ${period === p ? 'bg-primary text-primary-foreground' : 'hover:bg-muted/80'}`}
            >
              {p === 'day' ? '今日' : p === 'week' ? '本周' : p === 'month' ? '本月' : '本年'}
            </button>
          ))}
        </div>
      </div>

      {/* 统计 */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: '总交易笔数', value: stats.total_trades },
            { label: '买入笔数', value: stats.buy_count, color: 'text-stock-up' },
            { label: '卖出笔数', value: stats.sell_count, color: 'text-stock-down' },
            { label: '胜率', value: `${(stats.win_rate * 100).toFixed(1)}%`, color: stats.win_rate >= 0.5 ? 'text-success' : 'text-destructive' },
            { label: '净收益', value: fmtPnL(stats.net_profit), color: stockColor(stats.net_profit) },
            { label: '买总金额', value: fmtPnL(stats.total_buy_amount) },
            { label: '卖总金额', value: fmtPnL(stats.total_sell_amount) },
          ].map(({ label, value, color }) => (
            <div key={label} className="p-4 bg-card rounded-lg border border-border">
              <div className="text-sm text-muted-foreground">{label}</div>
              <div className={`text-xl font-bold font-mono-num mt-1 ${color || ''}`}>{value}</div>
            </div>
          ))}
        </div>
      )}

      {/* 交易列表 */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="p-4 border-b border-border">
          <h2 className="font-semibold">交易明细</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr className="text-left text-muted-foreground">
                <th className="p-3">时间</th>
                <th className="p-3">股票</th>
                <th className="p-3 text-center">方向</th>
                <th className="p-3 text-right">价格</th>
                <th className="p-3 text-right">数量</th>
                <th className="p-3 text-right">金额</th>
                <th className="p-3 text-right">手续费</th>
                <th className="p-3 text-center">状态</th>
                <th className="p-3">策略</th>
              </tr>
            </thead>
            <tbody className="table-striped">
              {!trades?.length && (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-muted-foreground">暂无交易记录</td>
                </tr>
              )}
              {trades?.map((t) => (
                <tr key={t.id} className="border-t border-border hover:bg-muted/30">
                  <td className="p-3">
                    <div className="text-xs">{fmtDate(t.trade_time)}</div>
                    <div className="text-xs text-muted-foreground">{fmtTime(t.trade_time)}</div>
                  </td>
                  <td className="p-3">
                    <div className="font-medium text-sm">{t.stock_name}</div>
                    <div className="text-xs text-muted-foreground">{t.stock_code}</div>
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${t.direction === 'BUY' ? 'bg-stock-up-bg text-stock-up' : 'bg-stock-down-bg text-stock-down'}`}>
                      {t.direction === 'BUY' ? '买入' : '卖出'}
                    </span>
                  </td>
                  <td className="p-3 text-right font-mono-num">¥{t.price}</td>
                  <td className="p-3 text-right font-mono-num">{t.shares}</td>
                  <td className="p-3 text-right font-mono-num">¥{t.amount.toFixed(2)}</td>
                  <td className="p-3 text-right font-mono-num text-muted-foreground">
                    ¥{(t.commission + t.stamp_tax + t.transfer_fee).toFixed(2)}
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      t.order_status === 'FILLED' ? 'bg-success/10 text-success'
                        : t.order_status === 'CANCELLED' ? 'bg-muted text-muted-foreground'
                        : 'bg-warning/10 text-warning'
                    }`}>
                      {t.order_status === 'FILLED' ? '已成交' : t.order_status === 'CANCELLED' ? '已取消' : t.order_status}
                    </span>
                  </td>
                  <td className="p-3 text-xs text-muted-foreground">{t.strategy || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 导航 */}
      <div className="flex gap-2">
        {(['/positions', '/trades', '/alerts', '/risk'] as string[]).map((href) => (
          <Link key={href} href={href} className="px-4 py-2 rounded text-sm bg-secondary hover:bg-secondary/80 transition-colors">
            {href === '/positions' ? '📈 持仓' : href === '/trades' ? '💹 交易' : href === '/alerts' ? '🔔 预警' : '🛡️ 风控'}
          </Link>
        ))}
      </div>
    </div>
  );
}
