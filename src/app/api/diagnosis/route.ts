import { NextRequest, NextResponse } from 'next/server';
import { getStoreData, getStoreDataById, getDiagnostics, insertDiagnostics } from '@/lib/db';

interface RuleContext {
  metrics: Record<string, number>;
  products: Record<string, unknown>[];
  history?: { date: string; metrics: Record<string, number> }[];
}

const RULES = [
  {
    id: 'low_conversion',
    check: (ctx: RuleContext) => {
      if (ctx.metrics.conversion_rate < 1) {
        return {
          type: 'conversion',
          severity: 'high' as const,
          message: `转化率偏低：${ctx.metrics.conversion_rate?.toFixed(2)}%（低于1%）`,
          recommendation: '建议：①优化商品详情页 ②检查价格竞争力 ③增加促销活动 ④提升主图吸引力',
        };
      }
      return null;
    },
  },
  {
    id: 'low_visitors',
    check: (ctx: RuleContext) => {
      if (ctx.metrics.visitors < 1000) {
        return {
          type: 'traffic',
          severity: 'medium' as const,
          message: `访客数较少：${ctx.metrics.visitors}（低于1000）`,
          recommendation: '建议：①增加推广投入 ②优化商品标题和关键词 ③参与平台活动',
        };
      }
      return null;
    },
  },
  {
    id: 'high_concentration',
    check: (ctx: RuleContext) => {
      if (ctx.products.length >= 3) {
        const sorted = [...ctx.products].sort((a, b) => (b.gmv as number) - (a.gmv as number));
        const top3Gmv = sorted.slice(0, 3).reduce((sum, p) => sum + (p.gmv as number), 0);
        const concentration = ctx.metrics.gmv > 0 ? (top3Gmv / ctx.metrics.gmv) * 100 : 0;
        if (concentration > 70) {
          return {
            type: 'product',
            severity: 'medium' as const,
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
    check: (ctx: RuleContext) => {
      if (ctx.metrics.avg_order_value < 50 && ctx.metrics.avg_order_value > 0) {
        return {
          type: 'order_value',
          severity: 'low' as const,
          message: `客单价偏低：¥${ctx.metrics.avg_order_value?.toFixed(2)}`,
          recommendation: '建议：①设置满减活动 ②推荐搭配商品 ③推出套餐组合',
        };
      }
      return null;
    },
  },
  {
    id: 'visitor_decline',
    check: (ctx: RuleContext) => {
      const history = ctx.history;
      if (!history || history.length < 2) return null;
      const latest = history[0]?.metrics?.visitors;
      const previous = history[1]?.metrics?.visitors;
      if (!latest || !previous || previous <= 0) return null;
      const change = ((latest - previous) / previous) * 100;
      if (change < -20) {
        return {
          type: 'traffic',
          severity: 'high' as const,
          message: `访客数下降预警：环比下降${Math.abs(change).toFixed(1)}%（${previous} → ${latest}）`,
          recommendation: '建议：①排查流量来源变化 ②检查竞品动态 ③加大推广力度 ④优化搜索排名',
        };
      }
      return null;
    },
  },
  {
    id: 'gmv_decline',
    check: (ctx: RuleContext) => {
      const history = ctx.history;
      if (!history || history.length < 2) return null;
      const latest = history[0]?.metrics?.gmv;
      const previous = history[1]?.metrics?.gmv;
      if (!latest || !previous || previous <= 0) return null;
      const change = ((latest - previous) / previous) * 100;
      if (change < -20) {
        return {
          type: 'sales',
          severity: 'high' as const,
          message: `销售额下降预警：环比下降${Math.abs(change).toFixed(1)}%（¥${(previous / 10000).toFixed(1)}万 → ¥${(latest / 10000).toFixed(1)}万）`,
          recommendation: '建议：①检查转化率和客单价变化 ②分析商品销售趋势 ③评估促销活动效果',
        };
      }
      return null;
    },
  },
  {
    id: 'low_cart_rate',
    check: (ctx: RuleContext) => {
      const cartRate = ctx.metrics.visitors > 0
        ? ((ctx.metrics.cart_adds || 0) / ctx.metrics.visitors) * 100
        : 0;
      if (cartRate > 0 && cartRate < 5) {
        return {
          type: 'engagement',
          severity: 'medium' as const,
          message: `加购率偏低：${cartRate.toFixed(2)}%（低于5%）`,
          recommendation: '建议：①优化商品主图和详情 ②增加评价和买家秀 ③设置限时优惠促进加购',
        };
      }
      return null;
    },
  },
  {
    id: 'top1_dominance',
    check: (ctx: RuleContext) => {
      if (ctx.products.length >= 2) {
        const sorted = [...ctx.products].sort((a, b) => (b.gmv as number) - (a.gmv as number));
        const top1Gmv = sorted[0]?.gmv as number || 0;
        const dominance = ctx.metrics.gmv > 0 ? (top1Gmv / ctx.metrics.gmv) * 100 : 0;
        if (dominance > 50) {
          return {
            type: 'product',
            severity: 'high' as const,
            message: `单一商品依赖风险：TOP1商品"${sorted[0]?.product_name || '未知'}"占销售额${dominance.toFixed(1)}%`,
            recommendation: '建议：①重点维护该爆款商品 ②同步培养第二梯队商品 ③降低单一商品断货风险',
          };
        }
      }
      return null;
    },
  },
];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const storeDataId = searchParams.get('storeDataId');

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const diagnoses = await getDiagnostics(userId, storeDataId);
    return NextResponse.json({ diagnoses });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, storeDataId } = await request.json();

    if (!userId || !storeDataId) {
      return NextResponse.json({ error: 'Missing userId or storeDataId' }, { status: 400 });
    }

    // 获取目标数据 + 历史（用于环比规则）
    const [storeData, allRecords] = await Promise.all([
      getStoreDataById(storeDataId, userId),
      getStoreData(userId, 30),
    ]);

    if (!storeData) {
      return NextResponse.json({ error: 'Store data not found' }, { status: 404 });
    }

    const history = allRecords.map(r => ({ date: r.import_date, metrics: r.metrics }));
    const ctx = { metrics: storeData.metrics, products: storeData.products, history };

    const diagnoses = RULES
      .map(rule => rule.check(ctx))
      .filter((d): d is NonNullable<typeof d> => d !== null);

    await insertDiagnostics(
      diagnoses.map(d => ({
        user_id: userId,
        store_data_id: storeDataId,
        diagnosis_type: d.type,
        severity: d.severity,
        message: d.message,
        recommendation: d.recommendation,
      }))
    );

    return NextResponse.json({ diagnoses });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
