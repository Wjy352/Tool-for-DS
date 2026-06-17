import { NextRequest, NextResponse } from 'next/server';

const DEEPSEEK_API = 'https://api.deepseek.com/v1/chat/completions';

interface DiagnosisItem {
  type: string;
  severity: 'high' | 'medium' | 'low';
  message: string;
  recommendation: string;
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        report: null,
        notice: 'AI 诊断需要配置 DeepSeek API Key。请在 .env.local 中设置 DEEPSEEK_API_KEY。',
      });
    }

    const { metrics, products, diagnoses } = await request.json() as {
      metrics: Record<string, number>;
      products: { product_name: string; gmv: number; visitors: number; conversion_rate: number; buyers: number }[];
      diagnoses: DiagnosisItem[];
    };

    if (!metrics) {
      return NextResponse.json({ error: 'Missing metrics' }, { status: 400 });
    }

    // 构建简洁的数据摘要
    const topProducts = (products || [])
      .sort((a, b) => (b.gmv || 0) - (a.gmv || 0))
      .slice(0, 5)
      .map(p => `  - ${p.product_name}: GMV ¥${(p.gmv / 10000).toFixed(2)}万, 转化率 ${(p.conversion_rate || 0).toFixed(2)}%, 访客 ${p.visitors || 0}`)
      .join('\n');

    const ruleFindings = (diagnoses || [])
      .map(d => `  - [${d.severity === 'high' ? '严重' : d.severity === 'medium' ? '中等' : '轻微'}] ${d.message}`)
      .join('\n') || '  无异常发现';

    const prompt = `你是一位资深的电商数据分析师，请基于以下数据为店铺做一份简短的分析报告（200字以内）：

**核心指标：**
- 销售额(GMV): ¥${((metrics.gmv || 0) / 10000).toFixed(2)}万
- 访客数: ${metrics.visitors || 0}
- 支付买家数: ${metrics.buyers || 0}
- 支付转化率: ${(metrics.conversion_rate || 0).toFixed(2)}%
- 客单价: ¥${(metrics.avg_order_value || 0).toFixed(2)}
- 加购人数: ${metrics.cart_adds || 0}
- 收藏人数: ${metrics.favorites || 0}

**TOP5 商品：**
${topProducts || '无'}

**规则诊断发现：**
${ruleFindings}

请按以下格式输出（markdown）：
### AI 综合诊断

**整体评估：**（1-2句话，概括店铺当前状况）

**关键发现：**（列出2-3个最重要的发现，每个1句话）

**优化建议：**（给出2-3条具体可执行的建议，按优先级排序）`;

    const response = await fetch(DEEPSEEK_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: '你是一位资深的电商数据分析师。请用简洁专业的语言分析店铺数据，给出具体可执行的建议。回复使用中文。' },
          { role: 'user', content: prompt },
        ],
        max_tokens: 600,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('DeepSeek API error:', response.status, errText);
      return NextResponse.json({
        report: null,
        error: `AI 服务暂时不可用 (${response.status})`,
      });
    }

    const result = await response.json();
    const report = result.choices?.[0]?.message?.content || null;

    return NextResponse.json({
      report,
      usage: result.usage,
    });
  } catch (err) {
    console.error('AI diagnosis error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
