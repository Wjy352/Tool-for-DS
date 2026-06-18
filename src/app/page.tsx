'use client';

import { useRouter } from 'next/navigation';
import { Upload, BarChart3, Lightbulb, FileDown, ArrowRight, Zap } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-white" suppressHydrationWarning>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
        <div className="max-w-5xl mx-auto px-4 py-20 sm:py-28 relative">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm mb-6">
              <Zap className="w-4 h-4" />
              专为拼多多商家打造
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 leading-tight">
              生意参谋数据
              <br className="sm:hidden" />
              一键分析诊断
            </h1>
            <p className="text-lg sm:text-xl text-blue-100 max-w-2xl mx-auto mb-10 leading-relaxed">
              上传从生意参谋导出的 CSV 或 Excel 文件，自动生成销售额趋势、转化漏斗、
              商品排行和智能诊断报告，几分钟看清店铺问题。
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => router.push('/auth/login')}
                className="w-full sm:w-auto px-8 py-3.5 bg-white text-blue-700 font-semibold rounded-xl hover:bg-blue-50 transition-colors shadow-lg shadow-black/10 inline-flex items-center justify-center gap-2"
              >
                免费开始使用
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => router.push('/dashboard?demo=1')}
                className="w-full sm:w-auto px-8 py-3.5 bg-white/10 text-white font-medium rounded-xl hover:bg-white/20 transition-colors border border-white/20 backdrop-blur-sm"
              >
                快速体验（无需注册）
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 工作流程 */}
      <section className="py-16 sm:py-20 bg-gray-50">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-900 mb-4">
            三步完成店铺诊断
          </h2>
          <p className="text-center text-gray-500 mb-12 max-w-xl mx-auto">
            不需要复杂配置，从上传数据到生成报告只需几分钟
          </p>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: '1',
                icon: Upload,
                title: '上传数据',
                desc: '上传从生意参谋导出的 CSV 或 XLSX 文件，支持流量、交易、全部类型',
                color: 'bg-blue-50 text-blue-600',
              },
              {
                step: '2',
                icon: BarChart3,
                title: '自动分析',
                desc: '系统自动解析数据，生成销售趋势、转化漏斗、商品排行等可视化图表',
                color: 'bg-violet-50 text-violet-600',
              },
              {
                step: '3',
                icon: Lightbulb,
                title: '智能诊断',
                desc: '8 项数据规则 + AI 分析，自动发现转化率低、流量下降、爆款依赖等问题',
                color: 'bg-amber-50 text-amber-600',
              },
              {
                step: '4',
                icon: FileDown,
                title: '导出报告',
                desc: '一键导出 PDF 分析报告，包含指标、诊断和商品排行，方便存档和分享',
                color: 'bg-emerald-50 text-emerald-600',
              },
            ].map(({ step, icon: Icon, title, desc, color }) => (
              <div key={step} className="bg-white rounded-xl p-6 shadow-sm card-hover text-center">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 ${color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="text-xs text-gray-400 font-medium mb-2">步骤 {step}</div>
                <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 生意参谋导出教程 */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-900 mb-4">
            如何从生意参谋导出数据？
          </h2>
          <p className="text-center text-gray-500 mb-12">
            按照以下步骤操作，导出的文件可直接上传
          </p>

          <div className="space-y-8">
            {[
              {
                title: '进入生意参谋',
                content: '登录拼多多商家后台，点击左侧导航栏「数据中心」→「生意参谋」',
                tip: '需要商家主账号或已授权的子账号',
              },
              {
                title: '选择数据范围',
                content: '在「商品」或「交易」模块中，选择你需要分析的时间范围（建议 7-30 天）',
                tip: '支持导出近 90 天数据',
              },
              {
                title: '下载数据报表',
                content: '点击页面右上角的「下载」或「导出」按钮，选择 Excel (.xlsx) 或 CSV 格式',
                tip: '支持 .csv 和 .xlsx 两种格式，建议使用 xlsx',
              },
              {
                title: '上传到本工具',
                content: '登录后点击上传区域，选择刚下载的文件，系统自动解析并生成分析报告',
                tip: '同一日期的数据重复上传会自动覆盖更新',
              },
            ].map((step, i) => (
              <div key={i} className="flex gap-4">
                <div className="flex-shrink-0 w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                  {i + 1}
                </div>
                <div className="flex-1 pt-1">
                  <h3 className="font-semibold text-gray-900 mb-1">{step.title}</h3>
                  <p className="text-gray-600 text-sm">{step.content}</p>
                  <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                    💡 {step.tip}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 支持格式 */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">支持的文件格式</h3>
          <div className="flex flex-wrap justify-center gap-3">
            {['.csv（CSV 逗号分隔）', '.xlsx（Excel 工作簿）', '.xls（Excel 97-2003）'].map(f => (
              <span key={f} className="px-4 py-2 bg-white rounded-full text-sm text-gray-600 shadow-sm border border-gray-100">
                {f}
              </span>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-4">
            自动识别生意参谋导出的列名，无需手动调整格式
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">开始分析你的店铺数据</h2>
          <p className="text-blue-100 mb-8">免费使用，无需下载安装，打开浏览器即可分析</p>
          <button
            onClick={() => router.push('/auth/login')}
            className="px-8 py-3.5 bg-white text-blue-700 font-semibold rounded-xl hover:bg-blue-50 transition-colors shadow-lg inline-flex items-center gap-2"
          >
            免费开始使用
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 页脚 */}
      <footer className="py-8 text-center text-sm text-gray-400 space-x-4">
        <span>PDD 电商数据分析仪表盘</span>
        <span>·</span>
        <a href="/privacy" className="hover:text-gray-500 underline underline-offset-2">隐私政策</a>
      </footer>
    </div>
  );
}
