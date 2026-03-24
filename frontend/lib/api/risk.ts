/**
 * 风控 API
 * CRUD /api/risk + 四层风控检查
 */
import { get, post, put, del } from './index';
import type {
  RiskRule,
  RiskStatus,
  RiskPreCheckResult,
  RiskLevelType,
  RiskRuleConfig,
  TradeDirection,
} from '@/types';

export interface RiskFilters {
  risk_level?: RiskLevelType;
  is_enabled?: boolean;
}

export const riskApi = {
  // ---- 风控规则 ----
  getRules: (filters?: RiskFilters): Promise<RiskRule[]> =>
    get<RiskRule[]>('/api/risk/rules', filters as Record<string, unknown>),

  createRule: (data: {
    name: string;
    risk_level: RiskLevelType;
    rule_config: RiskRuleConfig;
    action: 'WARN' | 'LOCK_POSITION' | 'LOCK_ACCOUNT';
    is_enabled?: boolean;
    priority?: number;
  }): Promise<RiskRule> =>
    post('/api/risk/rules', data),

  updateRule: (
    id: string,
    data: Partial<{
      name: string;
      rule_config: RiskRuleConfig;
      action: 'WARN' | 'LOCK_POSITION' | 'LOCK_ACCOUNT';
      is_enabled: boolean;
      priority: number;
    }>
  ): Promise<RiskRule> =>
    put(`/api/risk/rules/${id}`, data),

  toggleRule: (id: string): Promise<{ message: string }> =>
    post(`/api/risk/rules/${id}/toggle`, {}),

  deleteRule: (id: string): Promise<{ message: string }> =>
    del(`/api/risk/rules/${id}`),

  // ---- 四层风控状态 ----
  getStatus: (params?: {
    include_account?: boolean;
    include_strategy?: boolean;
    include_stock?: boolean;
  }): Promise<RiskStatus> =>
    get<RiskStatus>('/api/risk/status', params as Record<string, unknown>),

  preCheck: (params: {
    stock_code: string;
    direction: TradeDirection;
    price: number;
    shares: number;
  }): Promise<RiskPreCheckResult> =>
    post('/api/risk/pre-check', null, params as unknown as Record<string, unknown>),

  // ---- 风控模板 ----
  getTemplates: (): Promise<Array<{
    name: string;
    risk_level: RiskLevelType;
    description: string;
    rule_config: RiskRuleConfig;
  }>> => get('/api/risk/templates'),
};
