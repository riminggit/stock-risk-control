'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { toast } from 'sonner';

export default function RegisterPage() {
  const router = useRouter();
  const { register, isLoading, error, clearError } = useAuthStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    if (password !== confirm) { toast.error('两次密码不一致'); return; }
    if (password.length < 6) { toast.error('密码至少6位'); return; }
    try {
      await register(username, password);
      toast.success('注册成功，已自动登录');
      router.push('/positions');
    } catch { /* error handled in store */ }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
      <div className="w-full max-w-md p-8 bg-card rounded-lg border border-border">
        <h1 className="text-2xl font-bold text-center mb-2">注册账号</h1>
        <p className="text-sm text-muted-foreground text-center mb-6">创建您的 A股风控看板账户</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">用户名</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2 rounded bg-background border border-border focus:border-primary outline-none"
              placeholder="6-20位字母或数字"
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 rounded bg-background border border-border focus:border-primary outline-none"
              placeholder="至少6位"
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">确认密码</label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full px-4 py-2 rounded bg-background border border-border focus:border-primary outline-none"
              placeholder="再次输入密码"
              required
            />
          </div>

          {error && (
            <div className="p-3 rounded bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2 bg-primary text-primary-foreground rounded hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {isLoading ? '注册中...' : '注册'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          已有账号？<a href="/login" className="text-primary hover:underline">登录</a>
        </p>
      </div>
    </div>
  );
}
