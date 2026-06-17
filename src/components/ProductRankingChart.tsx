'use client';

import ReactECharts from 'echarts-for-react';
import { formatCurrency, formatNumber } from '@/lib/format';

interface Product {
  product_name: string;
  gmv: number;
  visitors: number;
  conversion_rate: number;
}

interface ProductRankingChartProps {
  products: Product[];
}

export default function ProductRankingChart({ products }: ProductRankingChartProps) {
  const sorted = [...products].sort((a, b) => b.gmv - a.gmv).slice(0, 10);
  // Y轴从下到上排列，所以 reverse
  const names = sorted.map(p => p.product_name.length > 12 ? p.product_name.slice(0, 12) + '...' : p.product_name).reverse();
  const gmvData = sorted.map(p => p.gmv).reverse();
  const visitorsData = sorted.map(p => p.visitors).reverse();

  const option = {
    tooltip: {
      trigger: 'axis' as const,
      backgroundColor: 'rgba(255,255,255,0.96)',
      borderColor: '#e5e7eb',
      borderWidth: 1,
      textStyle: { color: '#374151', fontSize: 13 },
      formatter: (params: any) => {
        const [gmv, visitors] = params;
        const fullName = sorted[sorted.length - 1 - gmv.dataIndex]?.product_name || gmv.name;
        return `<div style="font-weight:600;margin-bottom:4px">${fullName}</div>
          ${gmv.marker} 销售额 <b>${formatCurrency(gmv.value)}</b><br/>
          ${visitors.marker} 访客数 <b>${formatNumber(visitors.value)}</b>`;
      },
    },
    legend: {
      bottom: 0,
      textStyle: { color: '#6b7280', fontSize: 12 },
      itemWidth: 12,
      itemHeight: 8,
    },
    grid: { left: 4, right: 8, top: 16, bottom: 32, containLabel: true },
    yAxis: {
      type: 'category' as const,
      data: names,
      axisLine: { lineStyle: { color: '#e5e7eb' } },
      axisTick: { show: false },
      axisLabel: { color: '#374151', fontSize: 11 },
    },
    xAxis: {
      type: 'value' as const,
      axisLabel: { formatter: (v: number) => formatCurrency(v, 0), color: '#9ca3af', fontSize: 11 },
      splitLine: { lineStyle: { color: '#f3f4f6', type: 'dashed' as const } },
    },
    series: [
      {
        name: '销售额',
        type: 'bar' as const,
        data: gmvData,
        itemStyle: {
          color: {
            type: 'linear' as const,
            x: 0, y: 0, x2: 1, y2: 0,
            colorStops: [
              { offset: 0, color: '#3B82F6' },
              { offset: 1, color: '#93C5FD' },
            ],
          },
          borderRadius: [0, 4, 4, 0],
        },
        barMaxWidth: 20,
        label: {
          show: true,
          position: 'right' as const,
          formatter: (p: any) => formatCurrency(p.value, 0),
          color: '#6b7280',
          fontSize: 10,
        },
      },
      {
        name: '访客数',
        type: 'bar' as const,
        data: visitorsData,
        itemStyle: {
          color: {
            type: 'linear' as const,
            x: 0, y: 0, x2: 1, y2: 0,
            colorStops: [
              { offset: 0, color: '#10B981' },
              { offset: 1, color: '#6EE7B7' },
            ],
          },
          borderRadius: [0, 4, 4, 0],
        },
        barMaxWidth: 20,
        label: {
          show: true,
          position: 'right' as const,
          formatter: (p: any) => formatNumber(p.value, 0),
          color: '#6b7280',
          fontSize: 10,
        },
      },
    ],
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm card-hover mb-6">
      <h3 className="text-sm font-semibold text-gray-700 mb-2">商品销售排行</h3>
      <ReactECharts option={option} style={{ height: Math.max(300, sorted.length * 36 + 80) }} />
    </div>
  );
}
