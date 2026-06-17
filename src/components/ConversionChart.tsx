'use client';

import ReactECharts from 'echarts-for-react';
import { formatCompact, formatCurrency, formatPercent } from '@/lib/format';

interface ConversionChartProps {
  history: Array<{
    date: string;
    metrics: { conversion_rate: number; avg_order_value: number };
  }>;
}

export default function ConversionChart({ history }: ConversionChartProps) {
  const sorted = [...history].reverse();
  const dates = sorted.map(d => d.date.slice(5));
  const conversionData = sorted.map(d => d.metrics.conversion_rate);
  const aovData = sorted.map(d => d.metrics.avg_order_value);

  const option = {
    tooltip: {
      trigger: 'axis' as const,
      backgroundColor: 'rgba(255,255,255,0.96)',
      borderColor: '#e5e7eb',
      borderWidth: 1,
      textStyle: { color: '#374151', fontSize: 13 },
      formatter: (params: any) => {
        const [conv, aov] = params;
        return `<div style="font-weight:600;margin-bottom:4px">${conv.axisValue}</div>
          ${conv.marker} 转化率 <b>${formatPercent(conv.value)}</b><br/>
          ${aov.marker} 客单价 <b>${formatCurrency(aov.value)}</b>`;
      },
    },
    legend: {
      bottom: 0,
      textStyle: { color: '#6b7280', fontSize: 12 },
      itemWidth: 12,
      itemHeight: 8,
    },
    grid: { left: 8, right: 8, top: 40, bottom: 32, containLabel: true },
    xAxis: {
      type: 'category' as const,
      data: dates,
      axisLine: { lineStyle: { color: '#e5e7eb' } },
      axisTick: { show: false },
      axisLabel: { color: '#9ca3af', fontSize: 11 },
    },
    yAxis: [
      {
        type: 'value' as const,
        name: '转化率 (%)',
        position: 'left' as const,
        nameTextStyle: { color: '#9ca3af', fontSize: 11 },
        axisLabel: { color: '#9ca3af', fontSize: 11 },
        splitLine: { lineStyle: { color: '#f3f4f6', type: 'dashed' as const } },
      },
      {
        type: 'value' as const,
        name: '客单价 (¥)',
        position: 'right' as const,
        nameTextStyle: { color: '#9ca3af', fontSize: 11 },
        axisLabel: { formatter: (v: number) => `¥${formatCompact(v)}`, color: '#9ca3af', fontSize: 11 },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '转化率',
        type: 'line' as const,
        data: conversionData,
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { color: '#8B5CF6', width: 2 },
        itemStyle: { color: '#8B5CF6' },
        areaStyle: {
          color: {
            type: 'linear' as const,
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(139, 92, 246, 0.15)' },
              { offset: 1, color: 'rgba(139, 92, 246, 0.02)' },
            ],
          },
        },
      },
      {
        name: '客单价',
        type: 'line' as const,
        yAxisIndex: 1,
        data: aovData,
        smooth: true,
        symbol: 'diamond',
        symbolSize: 6,
        lineStyle: { color: '#F59E0B', width: 2 },
        itemStyle: { color: '#F59E0B' },
        areaStyle: {
          color: {
            type: 'linear' as const,
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(245, 158, 11, 0.15)' },
              { offset: 1, color: 'rgba(245, 158, 11, 0.02)' },
            ],
          },
        },
      },
    ],
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm card-hover mb-6">
      <h3 className="text-sm font-semibold text-gray-700 mb-2">转化率与客单价趋势</h3>
      <ReactECharts option={option} style={{ height: 350 }} />
    </div>
  );
}
