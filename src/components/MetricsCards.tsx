'use client';

import { DollarSign, Eye, TrendingUp, TrendingDown, ShoppingCart, Users, Heart, ShoppingBag } from 'lucide-react';
import { formatCurrency, formatNumber, formatPercent, formatChange } from '@/lib/format';

interface Metrics {
  gmv: number;
  visitors: number;
  buyers: number;
  conversion_rate: number;
  avg_order_value: number;
  favorites: number;
  cart_adds: number;
}

interface HistoryItem {
  date: string;
  metrics: Metrics;
}

interface MetricsCardsProps {
  metrics: Metrics;
  history?: HistoryItem[];
}

const cardDefs = [
  { key: 'gmv' as const,             label: '总销售额',   icon: DollarSign,   accent: 'bg-blue-50 text-blue-600' },
  { key: 'visitors' as const,        label: '访客数',     icon: Eye,          accent: 'bg-emerald-50 text-emerald-600' },
  { key: 'conversion_rate' as const, label: '转化率',     icon: TrendingUp,   accent: 'bg-violet-50 text-violet-600' },
  { key: 'avg_order_value' as const, label: '客单价',     icon: ShoppingCart, accent: 'bg-amber-50 text-amber-600' },
  { key: 'buyers' as const,          label: '成交买家数', icon: Users,        accent: 'bg-cyan-50 text-cyan-600' },
  { key: 'favorites' as const,       label: '收藏数',     icon: Heart,        accent: 'bg-rose-50 text-rose-600' },
  { key: 'cart_adds' as const,       label: '加购数',     icon: ShoppingBag,  accent: 'bg-indigo-50 text-indigo-600' },
] as const;

function formatValue(key: string, value: number): string {
  switch (key) {
    case 'gmv':
    case 'avg_order_value':
      return formatCurrency(value);
    case 'conversion_rate':
      return formatPercent(value);
    default:
      return formatNumber(value);
  }
}

export default function MetricsCards({ metrics, history }: MetricsCardsProps) {
  const prevMetrics = history && history.length > 1 ? history[1].metrics : null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-8">
      {cardDefs.map(({ key, label, icon: Icon, accent }) => {
        const value = metrics[key];
        const change = prevMetrics ? formatChange(value, prevMetrics[key]) : null;
        const isPositive = change && !change.startsWith('-');
        const isNegative = change && change.startsWith('-');

        return (
          <div key={key} className="bg-white p-4 rounded-lg shadow-sm card-hover">
            <div className="flex items-center gap-2.5 mb-2">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accent}`}>
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-xs text-gray-500">{label}</span>
            </div>
            <div className="text-lg font-bold text-gray-900">{formatValue(key, value)}</div>
            {change && (
              <div className={`text-xs mt-1 flex items-center gap-0.5 ${isPositive ? 'text-green-600' : isNegative ? 'text-red-600' : 'text-gray-400'}`}>
                {isPositive ? <TrendingUp className="w-3 h-3" /> : isNegative ? <TrendingDown className="w-3 h-3" /> : null}
                {change}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
