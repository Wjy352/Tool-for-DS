'use client';

import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import type { EChartsCoreOption } from 'echarts/core';
import { ScatterChart } from 'echarts/charts';
import { TooltipComponent, GridComponent, MarkLineComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/format';

echarts.use([ScatterChart, TooltipComponent, GridComponent, MarkLineComponent, CanvasRenderer]);

interface Product {
  product_name: string;
  gmv: number;
  visitors: number;
  conversion_rate: number;
  avg_order_value: number;
}

interface CrossAnalysisChartProps {
  products: Product[];
}

export default function CrossAnalysisChart({ products }: CrossAnalysisChartProps) {
  if (!products || products.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 card-hover">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">商品交叉分析</h3>
        <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
          暂无数据
        </div>
      </div>
    );
  }

  // 计算中位数（用于分区线）
  const sortedGmv = [...products].sort((a, b) => (b.gmv || 0) - (a.gmv || 0));
  const midGmv = sortedGmv[Math.floor(sortedGmv.length / 2)]?.gmv || 0;
  const sortedVisitors = [...products].sort((a, b) => (b.visitors || 0) - (a.visitors || 0));
  const midVisitors = sortedVisitors[Math.floor(sortedVisitors.length / 2)]?.visitors || 0;

  const scatterData = products.map(p => {
    // 气泡大小：转化率映射到 8-40
    const size = 8 + ((p.conversion_rate || 0) / 20) * 32;
    return {
      name: p.product_name,
      value: [p.visitors || 0, p.gmv || 0],
      symbolSize: Math.min(40, Math.max(8, size)),
      itemStyle: {
        shadowBlur: 8,
        shadowColor: 'rgba(0,0,0,0.12)',
        opacity: 0.85,
      },
      // 携带额外数据用于 tooltip
      _conversion: p.conversion_rate || 0,
      _aov: p.avg_order_value || 0,
    };
  });

  const option: EChartsCoreOption = {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(255,255,255,0.96)',
      borderColor: '#e5e7eb',
      borderWidth: 1,
      textStyle: { color: '#374151', fontSize: 13 },
      formatter: (params: unknown) => {
        const p = params as { name: string; value: number[]; _conversion: number; _aov: number };
        return `<div style="font-weight:600;margin-bottom:6px;font-size:14px">${p.name}</div>
          销售额 <b>${formatCurrency(p.value[1])}</b><br/>
          访客数 <b>${formatNumber(p.value[0])}</b><br/>
          转化率 <b>${formatPercent(p._conversion)}</b><br/>
          客单价 <b>${formatCurrency(p._aov)}</b>`;
      },
    },
    grid: { left: 8, right: 16, top: 24, bottom: 24, containLabel: true },
    xAxis: {
      type: 'value',
      name: '访客数',
      nameTextStyle: { color: '#9ca3af', fontSize: 11 },
      axisLabel: { formatter: (v: number) => formatNumber(v), color: '#9ca3af', fontSize: 10 },
      splitLine: { lineStyle: { color: '#f3f4f6', type: 'dashed' } },
    },
    yAxis: {
      type: 'value',
      name: '销售额',
      nameTextStyle: { color: '#9ca3af', fontSize: 11 },
      axisLabel: { formatter: (v: number) => formatCurrency(v, 0), color: '#9ca3af', fontSize: 10 },
      splitLine: { lineStyle: { color: '#f3f4f6', type: 'dashed' } },
    },
    series: [
      {
        type: 'scatter',
        data: scatterData,
        itemStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 1, y2: 1,
            colorStops: [
              { offset: 0, color: '#6366f1' },
              { offset: 0.5, color: '#06b6d4' },
              { offset: 1, color: '#10b981' },
            ],
          },
        },
        emphasis: {
          scale: 1.4,
          itemStyle: { shadowBlur: 16, shadowColor: 'rgba(0,0,0,0.2)' },
        },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#e5e7eb', type: 'dashed', width: 1 },
          data: [
            { xAxis: midVisitors, label: { show: false } },
            { yAxis: midGmv, label: { show: false } },
          ],
        },
      },
    ],
  };

  // 分析每个象限的商品
  const quadrants = {
    star: products.filter(p => (p.visitors || 0) >= midVisitors && (p.gmv || 0) >= midGmv),
    potential: products.filter(p => (p.visitors || 0) < midVisitors && (p.gmv || 0) >= midGmv),
    traffic: products.filter(p => (p.visitors || 0) >= midVisitors && (p.gmv || 0) < midGmv),
    tail: products.filter(p => (p.visitors || 0) < midVisitors && (p.gmv || 0) < midGmv),
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 card-hover">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-gray-700">商品交叉分析</h3>
        <span className="text-xs text-gray-400">气泡大小 = 转化率</span>
      </div>
      <p className="text-xs text-gray-400 mb-4">
        访客数（横轴）× 销售额（纵轴），虚线为所有商品中位数
      </p>

      <ReactEChartsCore
        echarts={echarts}
        option={option}
        style={{ height: '380px' }}
        notMerge
      />

      {/* 四象限图例 */}
      <div className="grid grid-cols-2 gap-2 mt-4">
        <div className="bg-emerald-50 rounded-lg p-3 text-center">
          <div className="text-xs text-gray-500">⭐ 明星商品</div>
          <div className="text-lg font-bold text-emerald-700">{quadrants.star.length}</div>
          <div className="text-xs text-gray-400">高流量+高销售额</div>
        </div>
        <div className="bg-amber-50 rounded-lg p-3 text-center">
          <div className="text-xs text-gray-500">🚀 潜力商品</div>
          <div className="text-lg font-bold text-amber-700">{quadrants.potential.length}</div>
          <div className="text-xs text-gray-400">低流量+高销售额</div>
        </div>
        <div className="bg-blue-50 rounded-lg p-3 text-center">
          <div className="text-xs text-gray-500">📢 流量商品</div>
          <div className="text-lg font-bold text-blue-700">{quadrants.traffic.length}</div>
          <div className="text-xs text-gray-400">高流量+低销售额</div>
        </div>
        <div className="bg-gray-50 rounded-lg p-3 text-center">
          <div className="text-xs text-gray-500">📦 长尾商品</div>
          <div className="text-lg font-bold text-gray-600">{quadrants.tail.length}</div>
          <div className="text-xs text-gray-400">低流量+低销售额</div>
        </div>
      </div>
    </div>
  );
}
