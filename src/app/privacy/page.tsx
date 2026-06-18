import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';

export const metadata: Metadata = {
  title: '隐私政策 - PDD 电商数据分析仪表盘',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          返回首页
        </Link>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Shield className="w-5 h-5 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">隐私政策</h1>
          </div>

          <div className="prose prose-sm max-w-none text-gray-600 space-y-6">
            <section>
              <h2 className="text-lg font-semibold text-gray-900">1. 数据收集</h2>
              <p>本工具仅收集为提供数据分析服务所必需的最少信息：</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>账号信息</strong>：注册时提供的邮箱地址，仅用于账号识别和登录认证</li>
                <li><strong>店铺数据</strong>：您主动上传的生意参谋导出文件中的聚合指标数据（销售额、访客数、转化率、客单价等）和商品排行数据</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">2. 不收集的数据</h2>
              <p>我们<strong>明确不收集</strong>以下信息：</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>单笔订单明细（订单号、买家信息、收货地址）</li>
                <li>商品成本、供应商、库存数量等经营机密</li>
                <li>支付账号、银行卡等财务信息</li>
                <li>浏览器指纹、位置信息等个人隐私</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">3. 数据存储</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>注册用户数据存储在腾讯云 CloudBase 数据库（国内节点）</li>
                <li>离线体验模式数据存储在浏览器本地存储（localStorage）中</li>
                <li>数据传输全程使用 HTTPS 加密</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">4. 数据使用</h2>
              <p>您的数据仅用于：</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>生成仪表盘图表和分析报告</li>
                <li>执行诊断规则，提供优化建议</li>
                <li>环比分析（与历史数据对比）</li>
              </ul>
              <p className="mt-2">我们<strong>不会</strong>将您的数据用于：广告投放、第三方共享、模型训练或任何商业用途。</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">5. 数据安全</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>数据库采用行级安全策略：每位商家只能访问自己的数据</li>
                <li>API 通信全程 HTTPS 加密</li>
                <li>定期安全审查和依赖更新</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">6. 数据删除</h2>
              <p>您可以随时删除已上传的数据。如需彻底删除账号及所有关联数据，请联系我们。</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">7. 联系方式</h2>
              <p>如有隐私相关问题，请通过以下方式联系：</p>
              <p>📧 wjy352@github.com</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900">8. 更新记录</h2>
              <p>本政策最后更新于 2026 年 6 月 17 日。如有重大变更，将通过网站公告通知。</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
