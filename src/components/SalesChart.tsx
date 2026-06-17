'use client';

import ReactECharts from 'echarts-for-react';
import { formatCompact, formatCurrency, formatNumber } from '@/lib/format';

interface HistoryItem {
  date: string;
  metrics: { gmv: number; visitors: number; conversion_rate: number };
}

interface SalesChartProps {
  history: HistoryItem[];
}

export default function SalesChart({ history }: SalesChartProps) {
  const sorted = [...history].reverse();
  const dates = sorted.map(d => d.date.slice(5));
  const gmvData = sorted.map(d => d.metrics.gmv);
  const visitorsData = sorted.map(d => d.metrics.visitors);

  const option = {
    tooltip: {
      trigger: 'axis' as const,
      backgroundColor: 'rgba(255,255,255,0.96)',
      borderColor: '#e5e7eb',
      borderWidth: 1,
      textStyle: { color: '#374151', fontSize: 13 },
      formatter: (params: any) => {
        const [gmv, visitors] = params;
        return `<div style="font-weight:600;margin-bottom:4px">${gmv.axisValue}</div>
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
        name: '销售额',
        position: 'left' as const,
        nameTextStyle: { color: '#9ca3af', fontSize: 11 },
        axisLabel: { formatter: (v: number) => formatCompact(v), color: '#9ca3af', fontSize: 11 },
        splitLine: { lineStyle: { color: '#f3f4f6', type: 'dashed' as const } },
      },
      {
        type: 'value' as const,
        name: '访客数',
        position: 'right' as const,
        nameTextStyle: { color: '#9ca3af', fontSize: 11 },
        axisLabel: { formatter: (v: number) => formatCompact(v), color: '#9ca3af', fontSize: 11 },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '销售额',
        type: 'bar' as const,
        data: gmvData,
        itemStyle: { color: '#3B82F6', borderRadius: [4, 4, 0, 0] },
        barMaxWidth: 40,
        markPoint: {
          data: [
            { type: 'max' as const, name: '最高', label: { fontSize: 10 } },
          ],
          symbolSize: 40,
        },
      },
      {
        name: '访客数',
        type: 'line' as const,
        yAxisIndex: 1,
        data: visitorsData,
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { color: '#10B981', width: 2 },
        itemStyle: { color: '#10B981' },
        areaStyle: {
          color: {
            type: 'linear' as const,
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(16, 185, 129, 0.2)' },
              { offset: 1, color: 'rgba(16, 185, 129, 0.02)' },
            ],
          },
        },
      },
    ],
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm card-hover mb-6">
      <h3 className="text-sm font-semibold text-gray-700 mb-2">销售额与访客趋势</h3>
      <ReactECharts option={option} style={{ height: 350 }} />
    </div>
  );
}
