// 客户端诊断引擎 — 11 项诊断规则

interface RuleContext {
  metrics: Record<string, number>;
  products: Record<string, unknown>[];
  history?: { date: string; metrics: Record<string, number> }[];
}

export interface Diagnosis {
  type: string;
  severity: 'high' | 'medium' | 'low';
  message: string;
  recommendation: string;
}

const RULES = [
  {
    id: 'low_conversion',
    check: (ctx: RuleContext): Diagnosis | null => {
      if (ctx.metrics.conversion_rate < 1) {
        return {
          type: 'conversion',
          severity: 'high',
          message: `转化率偏低：${ctx.metrics.conversion_rate?.toFixed(2)}%（低于1%）`,
          recommendation: '建议：①优化商品详情页 ②检查价格竞争力 ③增加促销活动 ④提升主图吸引力',
        };
      }
      return null;
    },
  },
  {
    id: 'low_visitors',
    check: (ctx: RuleContext): Diagnosis | null => {
      if (ctx.metrics.visitors < 1000) {
        return {
          type: 'traffic',
          severity: 'medium',
          message: `访客数较少：${ctx.metrics.visitors}（低于1000）`,
          recommendation: '建议：①增加推广投入 ②优化商品标题和关键词 ③参与平台活动',
        };
      }
      return null;
    },
  },
  {
    id: 'high_concentration',
    check: (ctx: RuleContext): Diagnosis | null => {
      if (ctx.products.length >= 3) {
        const sorted = [...ctx.products].sort((a, b) => (b.gmv as number) - (a.gmv as number));
        const top3Gmv = sorted.slice(0, 3).reduce((sum, p) => sum + (p.gmv as number), 0);
        const concentration = ctx.metrics.gmv > 0 ? (top3Gmv / ctx.metrics.gmv) * 100 : 0;
        if (concentration > 70) {
          return {
            type: 'product',
            severity: 'medium',
            message: `头部集中度过高：TOP3商品占销售额${concentration.toFixed(1)}%`,
            recommendation: '建议：①培养潜力款 ②分散风险 ③优化长尾商品',
          };
        }
      }
      return null;
    },
  },
  {
    id: 'low_aov',
    check: (ctx: RuleContext): Diagnosis | null => {
      if (ctx.metrics.avg_order_value < 50 && ctx.metrics.avg_order_value > 0) {
        return {
          type: 'order_value',
          severity: 'low',
          message: `客单价偏低：¥${ctx.metrics.avg_order_value?.toFixed(2)}`,
          recommendation: '建议：①设置满减活动 ②推荐搭配商品 ③推出套餐组合',
        };
      }
      return null;
    },
  },
  {
    id: 'visitor_decline',
    check: (ctx: RuleContext): Diagnosis | null => {
      const history = ctx.history;
      if (!history || history.length < 2) return null;
      const latest = history[0]?.metrics?.visitors;
      const previous = history[1]?.metrics?.visitors;
      if (!latest || !previous || previous <= 0) return null;
      const change = ((latest - previous) / previous) * 100;
      if (change < -20) {
        return {
          type: 'traffic',
          severity: 'high',
          message: `访客数下降预警：环比下降${Math.abs(change).toFixed(1)}%（${previous} → ${latest}）`,
          recommendation: '建议：①排查流量来源变化 ②检查竞品动态 ③加大推广力度 ④优化搜索排名',
        };
      }
      return null;
    },
  },
  {
    id: 'gmv_decline',
    check: (ctx: RuleContext): Diagnosis | null => {
      const history = ctx.history;
      if (!history || history.length < 2) return null;
      const latest = history[0]?.metrics?.gmv;
      const previous = history[1]?.metrics?.gmv;
      if (!latest || !previous || previous <= 0) return null;
      const change = ((latest - previous) / previous) * 100;
      if (change < -20) {
        return {
          type: 'sales',
          severity: 'high',
          message: `销售额下降预警：环比下降${Math.abs(change).toFixed(1)}%（¥${(previous / 10000).toFixed(1)}万 → ¥${(latest / 10000).toFixed(1)}万）`,
          recommendation: '建议：①检查转化率和客单价变化 ②分析商品销售趋势 ③评估促销活动效果',
        };
      }
      return null;
    },
  },
  {
    id: 'low_cart_rate',
    check: (ctx: RuleContext): Diagnosis | null => {
      const cartRate = ctx.metrics.visitors > 0
        ? ((ctx.metrics.cart_adds || 0) / ctx.metrics.visitors) * 100
        : 0;
      if (cartRate > 0 && cartRate < 5) {
        return {
          type: 'engagement',
          severity: 'medium',
          message: `加购率偏低：${cartRate.toFixed(2)}%（低于5%）`,
          recommendation: '建议：①优化商品主图和详情 ②增加评价和买家秀 ③设置限时优惠促进加购',
        };
      }
      return null;
    },
  },
  {
    id: 'top1_dominance',
    check: (ctx: RuleContext): Diagnosis | null => {
      if (ctx.products.length >= 2) {
        const sorted = [...ctx.products].sort((a, b) => (b.gmv as number) - (a.gmv as number));
        const top1Gmv = sorted[0]?.gmv as number || 0;
        const dominance = ctx.metrics.gmv > 0 ? (top1Gmv / ctx.metrics.gmv) * 100 : 0;
        if (dominance > 50) {
          return {
            type: 'product',
            severity: 'high',
            message: `单一商品依赖风险：TOP1商品"${sorted[0]?.product_name || '未知'}"占销售额${dominance.toFixed(1)}%`,
            recommendation: '建议：①重点维护该爆款商品 ②同步培养第二梯队商品 ③降低单一商品断货风险',
          };
        }
      }
      return null;
    },
  },
  // 9. 转化率突变预警（单日波动 > 50%，与均值比）
  {
    id: 'conversion_spike',
    check: (ctx: RuleContext) => {
      const history = ctx.history;
      if (!history || history.length < 3) return null;
      const rates = history.map(h => h.metrics.conversion_rate || 0).filter(r => r > 0);
      if (rates.length < 3) return null;
      const avg = rates.reduce((s, r) => s + r, 0) / rates.length;
      const latest = rates[0];
      if (avg > 0 && Math.abs(latest - avg) / avg > 0.5) {
        const direction = latest > avg ? '飙升' : '暴跌';
        return {
          type: 'conversion',
          severity: 'high',
          message: `转化率${direction}：最新${latest.toFixed(2)}%（近期均值${avg.toFixed(2)}%，波动${Math.abs(((latest - avg) / avg) * 100).toFixed(0)}%）`,
          recommendation: latest > avg
            ? '转化率异常飙升，建议：①排查是否有数据统计误差 ②检查是否参与了大型活动 ③确认订单真实性'
            : '转化率异常下降，建议：①检查商品详情页是否有变更 ②排查竞品价格变动 ③查看是否有差评影响',
        };
      }
      return null;
    },
  },
  // 10. 客单价环比下降 > 15%
  {
    id: 'aov_decline',
    check: (ctx: RuleContext) => {
      const history = ctx.history;
      if (!history || history.length < 2) return null;
      const latest = history[0]?.metrics?.avg_order_value;
      const previous = history[1]?.metrics?.avg_order_value;
      if (!latest || !previous || previous <= 0) return null;
      const change = ((latest - previous) / previous) * 100;
      if (change < -15) {
        return {
          type: 'order_value',
          severity: 'medium',
          message: `客单价下降预警：环比下降${Math.abs(change).toFixed(1)}%（¥${previous.toFixed(1)} → ¥${latest.toFixed(1)}）`,
          recommendation: '建议：①分析低价商品销售占比 ②检查满减活动是否拉低了客单价 ③推出高客单价套餐',
        };
      }
      return null;
    },
  },
  // 11. 滞销商品占比 > 30%（销量为 0）
  {
    id: 'dead_stock',
    check: (ctx: RuleContext) => {
      if (ctx.products.length < 5) return null;
      const zeroSales = ctx.products.filter(p => {
        const sales = p.sales_units as number || 0;
        return sales <= 0;
      }).length;
      const ratio = (zeroSales / ctx.products.length) * 100;
      if (ratio > 30) {
        return {
          type: 'product',
          severity: 'medium',
          message: `滞销商品占比过高：${zeroSales}/${ctx.products.length} 个商品无销量（${ratio.toFixed(1)}%）`,
          recommendation: '建议：①清理滞销商品减少店铺负担 ②对边缘商品进行清仓促销 ③分析滞销原因优化选品策略',
        };
      }
      return null;
    },
  },
];

export function runDiagnosis(ctx: RuleContext): Diagnosis[] {
  return RULES
    .map(rule => rule.check(ctx))
    .filter((d): d is Diagnosis => d !== null);
}
