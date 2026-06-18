import { describe, it, expect } from 'vitest';
import { formatCurrency, formatNumber, formatPercent, formatCompact } from '../format';

describe('formatCurrency', () => {
  it('formats yuan values', () => {
    expect(formatCurrency(0)).toBe('¥0.00');
    expect(formatCurrency(123)).toBe('¥123.00');
    expect(formatCurrency(123456)).toBe('¥12.35万');
    expect(formatCurrency(12345678)).toBe('¥1234.57万');
  });

  it('handles edge cases', () => {
    expect(formatCurrency(-1)).toBe('¥-1.00');
  });
});

describe('formatNumber', () => {
  it('formats numbers with wan units', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(999)).toBe('999');
    expect(formatNumber(10000)).toBe('1.00万');
    expect(formatNumber(1234567)).toBe('123.46万');
  });
});

describe('formatPercent', () => {
  it('formats percentages correctly', () => {
    expect(formatPercent(0)).toBe('0.00%');
    expect(formatPercent(3.5)).toBe('3.50%');
    expect(formatPercent(0.15)).toBe('0.15%');
  });
});

describe('formatCompact', () => {
  it('handles thousands and wan', () => {
    expect(formatCompact(500)).toBe('500');
    expect(formatCompact(5000)).toBe('5.0k');
    expect(formatCompact(50000)).toBe('5.0万');
    expect(formatCompact(5000000)).toBe('500.0万');
  });

  it('returns 0 for zero', () => {
    expect(formatCompact(0)).toBe('0');
  });
});
