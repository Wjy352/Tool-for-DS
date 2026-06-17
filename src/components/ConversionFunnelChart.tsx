'use client';

import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import type { EChartsCoreOption } from 'echarts/core';
import { FunnelChart } from 'echarts/charts';
import { TooltipComponent, GridComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { formatNumber } from '@/lib/format';

echarts.use([FunnelChart, TooltipComponent, GridComponent, CanvasRenderer]);

interface FunnelItem {
  name: string;
  value: number;
}

interface ConversionFunnelChartProps {
  metrics: {
    visitors: number;
    cart_adds: number;
    favorites: number;
    buyers: number;
  };
}

export default function ConversionFunnelChart({ metrics }: ConversionFunnelChartProps) {
  const stages: FunnelItem[] = [
    { name: '访客数', value: metrics.visitors || 0 },
    { name: '加购人数', value: metrics.cart_adds || 0 },
    { name: '收藏人数', value: metrics.favorites || 0 },
    { name: '支付买家数', value: metrics.buyers || 0 },
  ].filter(s => s.value > 0);

  const option: EChartsCoreOption = {
    tooltip: {
      trigger: 'item',
      formatter: (params: unknown) => {
        const p = params as { name: string; value: number; percent: number };
        const total = stages[0]?.value || 1;
        const rate = ((p.value / total) * 100).toFixed(1);
        return `<b>${p.name}</b><br/>数量: ${formatNumber(p.value)}<br/>整体转化率: ${rate}%`;
      },
    },
    series: [
      {
        type: 'funnel',
        left: '10%',
        top: 20,
        bottom: 20,
        width: '80%',
        min: 0,
        max: stages[0]?.value || 100,
        sort: 'descending',
        gap: 2,
        label: {
          show: true,
          position: 'inside',
          formatter: (params: unknown) => {
            const p = params as { name: string; value: number };
            return `${p.name}\n${formatNumber(p.value)}`;
          },
          fontSize: 12,
          lineHeight: 18,
        },
        labelLine: { show: false },
        itemStyle: {
          borderWidth: 0,
        },
        emphasis: {
          label: {
            fontSize: 14,
            fontWeight: 'bold',
          },
        },
        data: stages.map((s, i) => {
          const colors = [
            ['#6366f1', '#818cf8'], // visitors - indigo
            ['#8b5cf6', '#a78bfa'], // cart - violet
            ['#06b6d4', '#22d3ee'], // favorites - cyan
            ['#10b981', '#34d399'], // buyers - emerald
          ];
          return {
            name: s.name,
            value: s.value,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: colors[i]?.[0] || '#6b7280' },
                { offset: 1, color: colors[i]?.[1] || '#9ca3af' },
              ]),
            },
          };
        }),
      },
    ],
  };

  if (metrics.visitors <= 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 card-hover">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">转化漏斗</h3>
        <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
          暂无数据
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 card-hover">
      <h3 className="text-sm font-semibold text-gray-700 mb-2">转化漏斗</h3>
      <p className="text-xs text-gray-400 mb-4">访客 → 加购 → 收藏 → 成交</p>
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        style={{ height: '320px' }}
        notMerge
      />
    </div>
  );
}
