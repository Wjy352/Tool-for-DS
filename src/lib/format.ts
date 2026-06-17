// 数字格式化工具 — 中文电商数据显示

const FALLBACK = '--';

function safeNum(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** 金额格式化：153000 → "¥15.30万" */
export function formatCurrency(v: unknown, decimals = 2): string {
  const n = safeNum(v);
  if (n === null) return FALLBACK;
  if (n >= 1e8) return `¥${(n / 1e8).toFixed(decimals)}亿`;
  if (n >= 1e4) return `¥${(n / 1e4).toFixed(decimals)}万`;
  return `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

/** 大数格式化：33700 → "3.37万" */
export function formatNumber(v: unknown, decimals = 2): string {
  const n = safeNum(v);
  if (n === null) return FALLBACK;
  if (n >= 1e8) return `${(n / 1e8).toFixed(decimals)}亿`;
  if (n >= 1e4) return `${(n / 1e4).toFixed(decimals)}万`;
  return n.toLocaleString('zh-CN');
}

/** 百分比格式化 */
export function formatPercent(v: unknown, decimals = 2): string {
  const n = safeNum(v);
  if (n === null) return FALLBACK;
  return `${n.toFixed(decimals)}%`;
}

/** 图表轴标签紧凑格式 */
export function formatCompact(v: unknown): string {
  const n = safeNum(v);
  if (n === null) return FALLBACK;
  if (n >= 1e8) return `${(n / 1e8).toFixed(1)}亿`;
  if (n >= 1e4) return `${(n / 1e4).toFixed(1)}万`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  return String(Math.round(n));
}

/** 同比变化：返回 "+12.3%" 或 "-5.1%" 或 null */
export function formatChange(current: unknown, previous: unknown): string | null {
  const c = safeNum(current);
  const p = safeNum(previous);
  if (c === null || p === null || p === 0) return null;
  const delta = ((c - p) / p) * 100;
  const sign = delta >= 0 ? '+' : '';
  return `${sign}${delta.toFixed(1)}%`;
}
