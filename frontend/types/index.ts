/**
 * A股四层风控看板 - 完整 TypeScript 类型
 * 与后端 app/models/ + app/schemas/ 完全对齐
 */

// ============================================================
// User / Auth
// ============================================================

export type UserRole = 'ADMIN' | 'TRADER' | 'VIEWER';
export type UserStatus = 'ACTIVE' | 'DISABLED' | 'PENDING';
export type RiskProfile = 'AGGRESSIVE' | 'MODERATE' | 'CONSERVATIVE';

export interface User {
  id: string;
  username: string;
  email?: string;
  phone?: string;
  role: UserRole;
  status: UserStatus;
  total_capital: string;
  risk_profile: RiskProfile;
  feishu_webhook?: string;
  feishu_user_id?: string;
  wecom_webhook?: string;
  is_active: boolean;
  is_superuser: boolean;
  is_admin?: boolean;
  last_login_at?: string;
  last_login_ip?: string;
  login_count?: string;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

// ============================================================
// Position
// ============================================================

export interface Position {
  id: string;
  user_id: string;
  account_id?: string;
  stock_code: string;
  stock_name: string;
  market?: string;
  shares: number;
  available_shares: number;
  cost_price: number;
  current_price?: number;
  previous_close?: number;
  target_price?: number;
  stop_loss_price?: number;
  strategy?: string;
  tags?: string;
  is_enabled: boolean;
  is_locked?: boolean;
  lock_reason?: string;
  alert_triggered?: boolean;
  notes?: string;
  // 计算字段（后端返回）
  cost_total?: number;
  current_total?: number;
  profit_loss?: number;
  profit_loss_ratio?: number;
  day_change?: number;
  day_change_ratio?: number;
  realtime?: MarketTick;
  created_at?: string;
  updated_at?: string;
  opened_at?: string;
}

export interface PositionStats {
  total_positions: number;
  total_cost: number;
  total_value: number;
  total_profit_loss: number;
  profit_loss_ratio: number;
  strategy_breakdown?: StrategyBreakdown[];
}

export interface StrategyBreakdown {
  strategy: string;
  count: number;
  cost: number;
  value: number;
  profit_loss: number;
  profit_loss_ratio: number;
}

// ============================================================
// Trade
// ============================================================

export type TradeDirection = 'BUY' | 'SELL';
export type OrderStatus = 'SUBMITTED' | 'FILLED' | 'PARTIAL' | 'CANCELLED' | 'REJECTED';

export interface Trade {
  id: string;
  user_id: string;
  position_id?: string;
  account_id?: string;
  stock_code: string;
  stock_name: string;
  market?: string;
  direction: TradeDirection;
  price: number;
  shares: number;
  amount: number;
  commission: number;
  stamp_tax: number;
  transfer_fee: number;
  net_amount?: number;
  order_status: OrderStatus;
  trade_time: string;
  order_time?: string;
  strategy?: string;
  tags?: string;
  notes?: string;
  profit_loss?: number;
  profit_loss_ratio?: number;
  created_at?: string;
}

export interface TradeStats {
  period: string;
  start_date: string;
  end_date: string;
  total_trades: number;
  buy_count: number;
  sell_count: number;
  total_buy_amount: number;
  total_sell_amount: number;
  net_profit: number;
  win_count: number;
  win_rate: number;
  strategy_breakdown?: Record<string, {
    buy_count: number;
    sell_count: number;
    buy_amount: number;
    sell_amount: number;
    net: number;
  }>;
}

// ============================================================
// Alert
// ============================================================

export type AlertType =
  | 'PRICE_UP'
  | 'PRICE_DOWN'
  | 'PROFIT_TARGET'
  | 'LOSS_STOP'
  | 'CHANGE_RATE'
  | 'VOLUME_SPIKE'
  | 'RISK_LEVEL'
  | 'CIRCUIT_BREAKER';

export type AlertCondition = 'GTE' | 'LTE' | 'GT' | 'LT' | 'CROSS_UP' | 'CROSS_DOWN';
export type ThresholdType = 'VALUE' | 'PERCENT';
export type AlertLevel = 'INFO' | 'WARNING' | 'DANGER';

export interface AlertRule {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  alert_type: AlertType;
  stock_code?: string;
  stock_name?: string;
  threshold_value: number;
  threshold_type: ThresholdType;
  condition: AlertCondition;
  cooldown_minutes?: number;
  notify_browser?: boolean;
  notify_sound?: boolean;
  notify_feishu?: boolean;
  is_enabled: boolean;
  is_locked?: boolean;
  trigger_count?: number;
  last_triggered_at?: string;
  last_price?: number;
  created_at?: string;
  updated_at?: string;
}

export interface AlertHistory {
  id: string;
  user_id: string;
  alert_rule_id?: string;
  stock_code?: string;
  stock_name?: string;
  alert_type: AlertType;
  alert_name: string;
  threshold_value?: number;
  threshold_type?: ThresholdType;
  condition?: AlertCondition;
  current_value?: number;
  title: string;
  message: string;
  level: AlertLevel;
  notified_browser?: boolean;
  notified_feishu?: boolean;
  notified_sound?: boolean;
  triggered_at: string;
  created_at?: string;
}

// ============================================================
// Risk
// ============================================================

export type RiskLevelType = 'ACCOUNT' | 'STRATEGY' | 'STOCK' | 'TRADE';
export type RiskRuleAction = 'WARN' | 'LOCK_POSITION' | 'LOCK_ACCOUNT';
export type RiskStatusType = 'SAFE' | 'WARNING' | 'DANGER' | 'BLOCKED';

export interface RiskRule {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  risk_level: RiskLevelType;
  rule_config: RiskRuleConfig;
  action: RiskRuleAction;
  is_enabled: boolean;
  priority?: number;
  trigger_count?: number;
  last_triggered_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface RiskRuleConfig {
  max_position_ratio?: number;        // ACCOUNT: 最大仓位比例
  min_cash_ratio?: number;           // ACCOUNT: 最小现金比例
  max_drawdown?: number;              // ACCOUNT: 最大回撤
  daily_loss_limit?: number;          // ACCOUNT: 日内亏损限制
  circuit_breaker_loss?: number;      // ACCOUNT: 熔断亏损线
  max_strategy_ratio?: number;       // STRATEGY: 单策略仓位上限
  strategy_count_limit?: number;      // STRATEGY: 策略数量限制
  max_single_stock_ratio?: number;   // STOCK: 单股仓位上限
  max_industry_concentration?: number; // STOCK: 行业集中度
  max_stop_loss?: number;             // STOCK: 最大止损
  max_single_trade_ratio?: number;   // TRADE: 单笔交易金额上限
  max_trade_frequency?: number;       // TRADE: 最大交易频率
  price_deviation_limit?: number;    // TRADE: 价格偏离限制
  min_trade_interval?: number;       // TRADE: 最小交易间隔
}

export interface RiskLayer {
  level: RiskLevelType;
  name: string;
  status: RiskStatusType;
  warnings: RiskWarning[];
}

export interface RiskWarning {
  level: RiskStatusType;
  name: string;
  message: string;
  detail?: Record<string, unknown>;
}

export interface RiskStatus {
  overall_status: RiskStatusType;
  risk_level: number;  // 1-5
  timestamp: string;
  account_capital: number;
  layers: {
    account?: RiskLayer;
    strategy?: RiskLayer;
    stock?: RiskLayer;
    trade?: RiskLayer;
  };
  warnings: RiskWarning[];
  blocked: boolean;
  block_reason: string;
  total_positions?: number;
  positions_value?: number;
  cash_balance?: number;
  position_ratio?: number;
  daily_pnl?: number;
  current_drawdown?: number;
}

export interface RiskPreCheckResult {
  allowed: boolean;
  status: RiskStatusType;
  risk_level: number;
  warnings: RiskWarning[];
  blocked: boolean;
  block_reason: string;
  pre_trade_info: {
    stock_code: string;
    direction: TradeDirection;
    price: number;
    shares: number;
    amount: number;
    current_market_price?: number;
    price_deviation?: number;
  };
}

// ============================================================
// Market
// ============================================================

export interface MarketTick {
  stock_code: string;
  stock_name: string;
  current_price?: number;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  previous_close?: number;
  volume?: number;
  amount?: number;
  change?: number;
  change_ratio?: number;
  timestamp?: string;
  bid1?: number;
  ask1?: number;
}

export interface MarketIndex {
  code: string;
  name: string;
  current: number;
  change: number;
  change_ratio: number;
  volume: number;
  timestamp: string;
}

// ============================================================
// WebSocket
// ============================================================

export type WsMessageType =
  | 'price_update'
  | 'alert_triggered'
  | 'risk_warning'
  | 'risk_status_change'
  | 'position_update'
  | 'trade_executed'
  | 'system_notice'
  | 'heartbeat'
  | 'connected'
  | 'error';

export interface WsMessage<T = unknown> {
  type: WsMessageType;
  data: T;
  timestamp: string;
  message?: string;
}

export interface WsPriceUpdate {
  stock_code: string;
  current_price: number;
  change: number;
  change_ratio: number;
  volume: number;
  timestamp: string;
}

export interface WsAlertTriggered {
  alert_id: string;
  stock_code: string;
  stock_name: string;
  alert_type: AlertType;
  title: string;
  message: string;
  level: AlertLevel;
  current_value: number;
  threshold_value: number;
}

export interface WsRiskWarning {
  risk_level: number;
  overall_status: RiskStatusType;
  layer: RiskLevelType;
  message: string;
  warnings: RiskWarning[];
}

// ============================================================
// API Response
// ============================================================

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  code?: string;
  detail?: string;
  message?: string;
  status_code?: number;
}

// ============================================================
// UI State
// ============================================================

export type Theme = 'light' | 'dark' | 'system';
export type RefreshInterval = 5 | 10 | 30 | 60;

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
  created_at: string;
}
