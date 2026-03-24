'use client';

import { useQuery } from '@tanstack/react-query';
import { positionsApi, tradesApi, riskApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function PositionsPage() {
  const router = useRouter();
  const { isAuthenticated, logout } = useAuthStore();
  
  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const { data: positions } = useQuery({
    queryKey: ['positions'],
    queryFn: () => positionsApi.getAll().then(r => r.data),
    enabled: isAuthenticated,
  });

  const { data: stats } = useQuery({
    queryKey: ['positionStats'],
    queryFn: () => positionsApi.getStats().then(r => r.data),
    enabled: isAuthenticated,
  });

  const { data: riskStatus } = useQuery({
    queryKey: ['riskStatus'],
    queryFn: () => riskApi.getStatus().then(r => r.data),
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) return null;

  const statusColor = {
    SAFE: 'text-green-500',
    WARNING: 'text-yellow-500',
    DANGER: 'text-red-500',
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">持仓管理</h1>
          <button onClick={logout} className="px-4 py-2 text-sm bg-secondary rounded">退出</button>
        </div>

        {/* 统计卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="p-4 bg-card rounded-lg border border-border">
            <div className="text-sm text-muted-foreground">总持仓</div>
            <div className="text-2xl font-bold">{stats?.total_positions || 0}</div>
          </div>
          <div className="p-4 bg-card rounded-lg border border-border">
            <div className="text-sm text-muted-foreground">持仓市值</div>
            <div className="text-2xl font-bold">¥{stats?.total_value?.toLocaleString() || 0}</div>
          </div>
          <div className="p-4 bg-card rounded-lg border border-border">
            <div className="text-sm text-muted-foreground">总盈亏</div>
            <div className={`text-2xl font-bold ${(stats?.total_profit_loss || 0) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {stats?.total_profit_loss >= 0 ? '+' : ''}{stats?.total_profit_loss?.toLocaleString() || 0}
            </div>
          </div>
          <div className={`p-4 bg-card rounded-lg border border-border ${riskStatus ? 'border-l-4 ' + (riskStatus.overall_status === 'SAFE' ? 'border-l-green-500' : riskStatus.overall_status === 'WARNING' ? 'border-l-yellow-500' : 'border-l-red-500') : ''}`}>
            <div className="text-sm text-muted-foreground">风控状态</div>
            <div className={`text-2xl font-bold ${statusColor[riskStatus?.overall_status] || 'text-muted'}`}>
              {riskStatus?.overall_status === 'SAFE' ? '安全' : riskStatus?.overall_status === 'WARNING' ? '预警' : riskStatus?.overall_status === 'DANGER' ? '危险' : '加载中'}
            </div>
          </div>
        </div>

        {/* 持仓列表 */}
        <div className="bg-card rounded-lg border border-border">
          <div className="p-4 border-b border-border">
            <h2 className="font-semibold">持仓明细</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr className="text-left text-sm text-muted-foreground">
                  <th className="p-3">股票</th>
                  <th className="p-3">持仓</th>
                  <th className="p-3">成本</th>
                  <th className="p-3">现价</th>
                  <th className="p-3">盈亏</th>
                  <th className="p-3">盈亏%</th>
                  <th className="p-3">策略</th>
                </tr>
              </thead>
              <tbody>
                {positions?.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      暂无持仓，<a href="/positions/new" className="text-primary hover:underline">添加持仓</a>
                    </td>
                  </tr>
                )}
                {positions?.map((pos: any) => (
                  <tr key={pos.id} className="border-t border-border hover:bg-muted/30">
                    <td className="p-3">
                      <div className="font-medium">{pos.stock_name}</div>
                      <div className="text-xs text-muted-foreground">{pos.stock_code}</div>
                    </td>
                    <td className="p-3">{pos.shares}</td>
                    <td className="p-3">¥{pos.cost_price}</td>
                    <td className="p-3">¥{pos.current_price}</td>
                    <td className={`p-3 ${pos.profit_loss >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {pos.profit_loss >= 0 ? '+' : ''}{pos.profit_loss}
                    </td>
                    <td className={`p-3 ${pos.profit_loss_ratio >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {pos.profit_loss_ratio >= 0 ? '+' : ''}{pos.profit_loss_ratio}%
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded text-xs ${
                        pos.strategy === '妖股' ? 'bg-red-500/20 text-red-500' : 'bg-blue-500/20 text-blue-500'
                      }`}>
                        {pos.strategy || '稳健'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 导航 */}
        <div className="flex gap-4 mt-6">
          <a href="/positions" className="px-4 py-2 bg-primary text-primary-foreground rounded">持仓</a>
          <a href="/trades" className="px-4 py-2 bg-secondary rounded">交易</a>
          <a href="/alerts" className="px-4 py-2 bg-secondary rounded">预警</a>
          <a href="/risk" className="px-4 py-2 bg-secondary rounded">风控</a>
        </div>
      </div>
    </div>
  );
}
