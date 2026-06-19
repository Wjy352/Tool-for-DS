// CloudBase 云函数 — AI 智能诊断报告

const https = require('https');

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || '';
const DEEPSEEK_URL = 'api.deepseek.com';

function httpsPost(url, data, headers) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(data);
    const req = https.request(
      url,
      { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers } },
      (res) => {
        let chunks = '';
        res.on('data', (c) => (chunks += c));
        res.on('end', () => {
          try { resolve(JSON.parse(chunks)); }
          catch { reject(new Error(`HTTP ${res.statusCode}`)); }
        });
      }
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// HTTP 响应包装
function ok(data) {
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
    body: JSON.stringify(data),
  };
}

exports.main = async (event) => {
  // CORS 预检请求
  if (event.httpMethod === 'OPTIONS') {
    return ok({});
  }

  // 解析参数
  let params;
  try {
    params = typeof event.body === 'string' ? JSON.parse(event.body) : event;
  } catch {
    params = event;
  }
  const { metrics, products, diagnoses } = params;

  if (!DEEPSEEK_API_KEY) {
    return ok({ notice: '未配置 DeepSeek API Key。' });
  }

  if (!metrics) {
    return ok({ error: '缺少 metrics 数据' });
  }

  // 构建 prompt
  const topProducts = (products || []).slice(0, 5)
    .map((p, i) => `${i + 1}. ${p.product_name} — GMV ¥${((p.gmv || 0) / 10000).toFixed(1)}万, 转化率 ${(p.conversion_rate || 0).toFixed(1)}%`)
    .join('\n');

  const diagSummary = (diagnoses || [])
    .map(d => `[${d.severity === 'high' ? '严重' : d.severity === 'medium' ? '中等' : '轻微'}] ${d.message}`)
    .join('\n');

  const prompt = `作为电商数据分析专家，请根据以下拼多多店铺数据生成一份简洁的分析报告（200字以内）：

核心指标：
- 销售额(GMV)：¥${((metrics.gmv || 0) / 10000).toFixed(1)}万
- 访客数：${metrics.visitors || 0}
- 支付买家数：${metrics.buyers || 0}
- 支付转化率：${(metrics.conversion_rate || 0).toFixed(2)}%
- 客单价：¥${(metrics.avg_order_value || 0).toFixed(1)}
- 加购人数：${metrics.cart_adds || 0}
- 收藏人数：${metrics.favorites || 0}

TOP5 商品：
${topProducts || '无商品数据'}

诊断发现：
${diagSummary || '未发现明显问题'}

请用中文输出：
1. 总体评价（1句话）
2. 关键发现（2-3条）
3. 优化建议（2-3条具体可执行的建议）`;

  try {
    const result = await httpsPost(
      `https://${DEEPSEEK_URL}/v1/chat/completions`,
      {
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: '你是拼多多电商数据分析专家，擅长从数据中发现店铺问题并给出可执行的优化建议。回答简洁专业，用中文。' },
          { role: 'user', content: prompt },
        ],
        max_tokens: 500,
        temperature: 0.7,
      },
      { Authorization: `Bearer ${DEEPSEEK_API_KEY}` }
    );

    if (result.choices && result.choices[0]) {
      return ok({ report: result.choices[0].message.content });
    }
    return ok({ error: 'DeepSeek 返回异常' });
  } catch (err) {
    return ok({ error: 'AI 服务请求失败：' + (err.message || '未知错误') });
  }
};
