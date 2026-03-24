/**
 * A股专用工具函数
 * - 涨跌幅/盈亏/市值格式化
 * - 股票代码解析
 * - 颜色判断
 */
import dayjs from 'dayjs';

// ============================================================
// 基础
// ============================================================
function isValid(v: number) { return Number.isFinite(v); }

// ============================================================
// 涨跌颜色（A 股红涨绿跌）
// ============================================================
export function stockColor(v: number) {
  if (v > 0) return 'text-stock-up';
  if (v < 0) return 'text-stock-down';
  return 'text-muted-foreground';
}

export function stockBgClass(v: number) {
  if (v > 0) return 'bg-stock-up-bg';
  if (v < 0) return 'bg-stock-down-bg';
  return '';
}

// ============================================================
// 格式化
// ============================================================

/** 涨跌幅（A股%显示） */
export function fmtChange(v: number, showSign = true): string {
  if (!isValid(v)) return '0.00%';
  const sign = showSign && v > 0 ? '+' : '';
  return `${sign}${v.toFixed(2)}%`;
}

/** 盈亏金额（自动切换万/元） */
export function fmtPnL(v: number): string {
  if (!isValid(v)) return '0.00';
  const sign = v >= 0 ? '+' : '-';
  const abs = Math.abs(v);
  if (abs >= 10_000) return `${sign}${(abs / 10_000).toFixed(2)}万`;
  return `${sign}${abs.toFixed(2)}元`;
}

/** 市值（自动切换亿/万/元） */
export function fmtMktVal(v: number): string {
  if (!isValid(v)) return '0';
  if (v >= 1_0000_0000) return `${(v / 1_0000_0000).toFixed(2)}亿`;
  if (v >= 1_0000) return `${(v / 1_0000).toFixed(2)}万`;
  return `${v.toFixed(2)}元`;
}

/** 价格（精确到分） */
export function fmtPrice(v: number): string {
  if (!isValid(v)) return '0.00';
  return v.toFixed(2);
}

/** 股票代码 → 市场 */
export function stockMarket(code: string): string {
  if (!code) return '未知';
  if (code.startsWith('6')) return '上证';
  if (code.startsWith('0') || code.startsWith('3')) return '深证';
  if (code.startsWith('8') || code.startsWith('4')) return '北交所';
  return '其他';
}

// ============================================================
// 风控状态
// ============================================================

export function riskStatusColor(s: string) {
  switch (s) {
    case 'SAFE': return 'text-risk-safe';
    case 'WARNING': return 'text-risk-warning';
    case 'DANGER': return 'text-risk-danger';
    case 'BLOCKED': return 'text-risk-danger font-bold';
    default: return 'text-muted-foreground';
  }
}

export function riskStatusBg(s: string) {
  switch (s) {
    case 'SAFE': return 'bg-risk-safe';
    case 'WARNING': return 'bg-risk-warning';
    case 'DANGER': return 'bg-risk-danger';
    case 'BLOCKED': return 'bg-risk-danger';
    default: return '';
  }
}

// ============================================================
// 日期
// ============================================================

export function fmtTime(d: string | Date) { return dayjs(d).format('HH:mm:ss'); }
export function fmtDate(d: string | Date) { return dayjs(d).format('MM-DD'); }
export function fmtDateTime(d: string | Date) { return dayjs(d).format('YYYY-MM-DD HH:mm:ss'); }

export function fmtRelative(d: string | Date): string {
  const diff = dayjs().diff(dayjs(d), 'minute');
  if (diff < 1) return '刚刚';
  if (diff < 60) return `${diff}分钟前`;
  if (diff < 1440) return `${Math.floor(diff / 60)}小时前`;
  return fmtDate(d);
}

/** 是否交易时段（9:30-11:30 / 13:00-15:00） */
export function isMarketTime(): boolean {
  const now = dayjs();
  const day = now.day();
  if (day === 0 || day === 6) return false;
  const m = now.hour() * 60 + now.minute();
  return (m >= 570 && m <= 690) || (m >= 780 && m <= 900);
}
