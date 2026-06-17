'use client';

import { Sparkles, Loader2, AlertCircle, ChevronRight } from 'lucide-react';

interface AIReportProps {
  report: string | null;
  loading: boolean;
  error: string | null;
  notice: string | null;
}

export default function AIReport({ report, loading, error, notice }: AIReportProps) {
  // 未配置 API Key 的提示
  if (notice) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 card-hover">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-1">AI 智能诊断</h3>
            <p className="text-xs text-gray-400 mb-3">{notice}</p>
            <a
              href="https://platform.deepseek.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-blue-500 hover:text-blue-600"
            >
              获取 API Key <ChevronRight className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  // 加载中
  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 card-hover">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
          <div>
            <h3 className="text-sm font-semibold text-gray-700">AI 智能诊断</h3>
            <p className="text-xs text-gray-400">正在生成分析报告...</p>
          </div>
        </div>
      </div>
    );
  }

  // 错误
  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 card-hover">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0">
            <AlertCircle className="w-4 h-4 text-red-500" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-1">AI 智能诊断</h3>
            <p className="text-xs text-gray-400">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // 有报告
  if (report) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 card-hover">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-blue-500" />
          <h3 className="text-sm font-semibold text-gray-700">AI 智能诊断</h3>
          <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-medium">
            AI
          </span>
        </div>
        <div
          className="prose prose-sm max-w-none text-gray-600 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-gray-800 [&_h3]:mt-3 [&_h3]:mb-1 [&_strong]:text-gray-800 [&_ul]:text-xs [&_li]:mb-0.5"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(report) }}
        />
      </div>
    );
  }

  return null;
}

// 简单的 markdown → HTML 渲染（轻量级，无需额外依赖）
function renderMarkdown(md: string): string {
  return md
    // 标题
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-base font-semibold text-gray-800 mt-4 mb-2">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-lg font-bold text-gray-900 mt-4 mb-2">$1</h1>')
    // 粗体
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    // 列表
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/((?:<li>.*<\/li>\n?)+)/g, '<ul class="list-disc pl-4 space-y-0.5 my-1">$1</ul>')
    // 换行
    .replace(/\n\n/g, '<br/>')
    .replace(/\n/g, '<br/>');
}
