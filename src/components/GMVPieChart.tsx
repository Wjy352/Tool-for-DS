'use client';

import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import type { EChartsCoreOption } from 'echarts/core';
import { PieChart } from 'echarts/charts';
import { TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { formatCurrency, formatPercent } from '@/lib/format';

echarts.use([PieChart, TooltipComponent, LegendComponent, CanvasRenderer]);

interface Product {
  product_name: string;
  gmv: number;
}

interface GMVPieChartProps {
  products: Product[];
}

export default function GMVPieChart({ products }: GMVPieChartProps) {
  if (!products || products.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 card-hover">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">销售额分布</h3>
        <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
          暂无数据
        </div>
      </div>
    );
  }

  const totalGmv = products.reduce((s, p) => s + (p.gmv || 0), 0);
  const sorted = [...products].sort((a, b) => (b.gmv || 0) - (a.gmv || 0));

  // TOP5 + "其他"
  const top5 = sorted.slice(0, 5);
  const otherGmv = sorted.slice(5).reduce((s, p) => s + (p.gmv || 0), 0);

  const pieData = top5.map(p => ({
    name: p.product_name.length > 8 ? p.product_name.slice(0, 8) + '...' : p.product_name,
    value: p.gmv || 0,
    fullName: p.product_name,
  }));

  if (otherGmv > 0) {
    pieData.push({ name: '其他商品', value: otherGmv, fullName: `其他 ${sorted.length - 5} 个商品` });
  }

  const COLORS = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  const option: EChartsCoreOption = {
    tooltip: {
      trigger: 'item',
      formatter: (params: unknown) => {
        const p = params as { name: string; value: number; percent: number; data: { fullName: string } };
        return `<b>${p.data.fullName || p.name}</b><br/>销售额: ${formatCurrency(p.value)}<br/>占比: ${formatPercent(p.percent / 100)}`;
      },
    },
    legend: {
      orient: 'horizontal',
      bottom: 0,
      left: 'center',
      itemWidth: 10,
      itemHeight: 10,
      textStyle: { fontSize: 11, color: '#6b7280' },
    },
    grid: { bottom: 60 },
    series: [
      {
        type: 'pie',
        radius: ['45%', '70%'],
        center: ['50%', '45%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 4,
          borderColor: '#fff',
          borderWidth: 2,
        },
        label: {
          show: true,
          position: 'inside',
          formatter: '{d}%',
          fontSize: 11,
          fontWeight: 'bold',
          color: '#fff',
        },
        emphasis: {
          label: { fontSize: 16, fontWeight: 'bold' },
          scaleSize: 8,
        },
        data: pieData.map((d, i) => ({
          ...d,
          itemStyle: { color: COLORS[i % COLORS.length] },
        })),
      },
    ],
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 card-hover">
      <h3 className="text-sm font-semibold text-gray-700 mb-2">销售额分布</h3>
      <p className="text-xs text-gray-400 mb-4">各商品 GMV 占比（总额 {formatCurrency(totalGmv)}）</p>
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        style={{ height: '320px' }}
        notMerge
      />
    </div>
  );
}
