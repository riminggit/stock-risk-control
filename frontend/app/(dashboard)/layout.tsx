/**
 * 仪表盘布局（含侧边栏 + 顶部导航）
 * 包含：Logo、导航菜单、用户信息、主题切换
 */
'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore, useAlertStore, useUIStore } from '@/stores';
import { toast } from 'sonner';

const NAV_ITEMS = [
  { href: '/positions', label: '持仓管理', icon: '📈' },
  { href: '/trades', label: '交易记录', icon: '💹' },
  { href: '/alerts', label: '预警规则', icon: '🔔' },
  { href: '/risk', label: '风控设置', icon: '🛡️' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, user, logout } = useAuthStore();
  const { unreadCount } = useAlertStore();
  const { sidebarCollapsed, toggleSidebar } = useUIStore();

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const handleLogout = () => {
    logout();
    toast.success('已退出登录');
    router.push('/login');
  };

  if (!isAuthenticated) return null;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* 侧边栏 */}
      <aside className={`flex flex-col bg-card border-r border-border transition-all duration-300 ${sidebarCollapsed ? 'w-16' : 'w-56'}`}>
        {/* Logo */}
        <div className="flex items-center gap-3 p-4 border-b border-border">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-bold shrink-0">
            🛡️
          </div>
          {!sidebarCollapsed && (
            <div className="overflow-hidden">
              <div className="font-bold text-sm whitespace-nowrap">A股风控</div>
              <div className="text-xs text-muted-foreground whitespace-nowrap">四层防御系统</div>
            </div>
          )}
        </div>

        {/* 导航 */}
        <nav className="flex-1 p-2 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors relative ${
                  active
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <span className="text-base shrink-0">{item.icon}</span>
                {!sidebarCollapsed && <span className="whitespace-nowrap">{item.label}</span>}
                {/* 预警未读徽章 */}
                {!sidebarCollapsed && item.href === '/alerts' && unreadCount > 0 && (
                  <span className="ml-auto bg-destructive text-destructive-foreground text-xs rounded-full px-1.5 py-0.5 min-w-[20px] text-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* 折叠按钮 */}
        <div className="p-2 border-t border-border">
          <button
            onClick={toggleSidebar}
            className="flex items-center justify-center w-full p-2 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
          >
            {sidebarCollapsed ? '→' : '←'}
          </button>
        </div>
      </aside>

      {/* 主内容区 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 顶部栏 */}
        <header className="flex items-center justify-between px-6 py-3 border-b border-border bg-card">
          <div className="text-sm text-muted-foreground">
            欢迎，<span className="text-foreground font-medium">{user?.username || '交易员'}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs px-2 py-1 rounded bg-primary/10 text-primary">
              {user?.role === 'ADMIN' ? '管理员' : user?.role === 'TRADER' ? '交易员' : '查看者'}
            </span>
            <button
              onClick={handleLogout}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              退出
            </button>
          </div>
        </header>

        {/* 页面内容 */}
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
