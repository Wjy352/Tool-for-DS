'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';
import { Calendar, Package, Clock, LogOut, Download } from 'lucide-react';
import { exportPDF } from '@/lib/export-pdf';
import MetricsCards from '@/components/MetricsCards';
import SalesChart from '@/components/SalesChart';
import ConversionChart from '@/components/ConversionChart';
import ProductRankingChart from '@/components/ProductRankingChart';
import DiagnosisPanel from '@/components/DiagnosisPanel';
import ProductTable from '@/components/ProductTable';
import FileUpload from '@/components/FileUpload';
import DateRangeSelector from '@/components/DateRangeSelector';
import ConversionFunnelChart from '@/components/ConversionFunnelChart';
import GMVPieChart from '@/components/GMVPieChart';
import AIReport from '@/components/AIReport';
import CrossAnalysisChart from '@/components/CrossAnalysisChart';
import { DashboardSkeleton } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

interface Metrics {
  gmv: number;
  visitors: number;
  buyers: number;
  conversion_rate: number;
  avg_order_value: number;
  favorites: number;
  cart_adds: number;
}

interface Product {
  product_name: string;
  gmv: number;
  visitors: number;
  conversion_rate: number;
  avg_order_value: number;
}

interface Diagnosis {
  type: string;
  severity: 'high' | 'medium' | 'low';
  message: string;
  recommendation: string;
}

interface HistoryItem {
  date: string;
  metrics: Metrics;
  source_file?: string;
}

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [userId, setUserId] = useState<string | null>(null);
  const [supabase, setSupabase] = useState<ReturnType<typeof createClient> | null>(null);
  const router = useRouter();

  // 根据选中的日期范围过滤历史数据
  const filteredHistory = useMemo(() => {
    if (dateRange === 'all' || history.length === 0) return history;

    const now = new Date();
    const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90;
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    return history.filter(h => h.date >= cutoff);
  }, [history, dateRange]);

  // 可用日期列表（用于显示）
  const availableDates = useMemo(() => {
    const dates = [...new Set(history.map(h => h.date))].sort();
    return dates;
  }, [history]);

  const fetchData = useCallback(async (uid: string) => {
    setLoading(true);

    const res = await fetch(`/api/dashboard?userId=${uid}`);
    const data = await res.json();

    if (data.metrics) {
      setMetrics(data.metrics);
      setProducts(data.products);
      setHistory(data.history || []);
    } else {
      setMetrics(null);
      setProducts([]);
      setHistory([]);
    }

    const diagRes = await fetch(`/api/diagnosis?userId=${uid}`);
    const diagData = await diagRes.json();
    if (diagData.diagnoses) {
      setDiagnoses(diagData.diagnoses.slice(0, 5));
    } else {
      setDiagnoses([]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) {
      setSupabase(createClient(url, key));
    } else {
      setUserId('demo-user');
      fetchData('demo-user');
    }
  }, [fetchData]);

  useEffect(() => {
    if (!supabase) return;

    let cancelled = false;
    const getUser = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (cancelled) return;
        if (user) {
          setUserId(user.id);
          fetchData(user.id);
        }
        // 未登录则保持 demo-user（已在第一个 useEffect 设置）
      } catch {
        // Supabase 不可用时静默回退到 demo 模式
        if (!cancelled) {
          console.warn('Supabase auth unavailable, using demo mode');
        }
      }
    };
    getUser();
    return () => { cancelled = true; };
  }, [supabase, fetchData]);

  // 当 metrics 和 diagnoses 就绪时获取 AI 报告
  useEffect(() => {
    if (!metrics || !userId) return;

    let cancelled = false;
    setAiLoading(true);
    setAiError(null);
    setAiNotice(null);

    fetch('/api/ai-diagnosis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metrics, products, diagnoses }),
    })
      .then(res => res.json())
      .then(data => {
        if (cancelled) return;
        if (data.notice) setAiNotice(data.notice);
        else if (data.error) setAiError(data.error);
        else if (data.report) setAiReport(data.report);
        else setAiError('未能生成 AI 报告');
      })
      .catch(() => {
        if (!cancelled) setAiError('AI 服务请求失败');
      })
      .finally(() => {
        if (!cancelled) setAiLoading(false);
      });

    return () => { cancelled = true; };
  }, [metrics, diagnoses, products, userId]);

  const handleFileUpload = useCallback(async (file: File) => {
    if (!userId) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('userId', userId);

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();

      if (data.success) {
        await fetch('/api/diagnosis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, storeDataId: data.id }),
        });

        fetchData(userId);
        return {
          isUpdate: data.isUpdate || false,
          importSource: data.importSource || 'full',
          productCount: data.productCount || 0,
        };
      }
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
    }

    return undefined;
  }, [userId, fetchData]);

  const handleExportPDF = () => {
    if (!metrics) return;
    exportPDF({
      metrics,
      products,
      diagnoses,
      dateRange: dateRange === 'all' ? '全部' : `近 ${dateRange === '7d' ? '7' : dateRange === '30d' ? '30' : '90'} 天`,
    });
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push('/auth/login');
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  const hasData = metrics !== null;

  return (
    <div className="min-h-screen bg-gray-50" suppressHydrationWarning>
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex justify-between items-center">
          <div className="flex items-center gap-2 sm:gap-3">
            <h1 className="text-base sm:text-lg font-bold text-gray-900">电商数据分析仪表盘</h1>
            {hasData && (
              <span className="hidden sm:inline text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium">
                已连接
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {hasData && (
              <button
                onClick={handleExportPDF}
                className="flex items-center gap-1.5 text-xs sm:text-sm text-blue-600 hover:text-blue-700 transition-colors px-2 py-1 rounded-lg hover:bg-blue-50"
              >
                <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">导出 PDF</span>
              </button>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">退出登录</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
        {/* 上传区域 */}
        <div className="mb-6">
          <FileUpload onUpload={handleFileUpload} uploading={uploading} />
        </div>

        {hasData ? (
          <>
            {/* 数据概览栏 */}
            <div className="mb-6 flex items-center justify-between text-xs text-gray-500 bg-white rounded-lg px-4 py-2.5 shadow-sm flex-wrap gap-2">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>最新: <b className="text-gray-700">{history[0]?.date || '--'}</b></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" />
                  <span>{products.length} 个商品</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{filteredHistory.length}/{history.length} 条记录</span>
                </div>
              </div>
              <DateRangeSelector
                selected={dateRange}
                onChange={setDateRange}
                availableDates={availableDates}
              />
            </div>

            <MetricsCards metrics={metrics} history={filteredHistory} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <SalesChart history={filteredHistory} />
              <ConversionChart history={filteredHistory} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <GMVPieChart products={products} />
              <ConversionFunnelChart metrics={metrics} />
            </div>

            <DiagnosisPanel diagnoses={diagnoses} />

            <div className="mt-6">
              <AIReport
                report={aiReport}
                loading={aiLoading}
                error={aiError}
                notice={aiNotice}
              />
            </div>

            <ProductRankingChart products={products} />

            <div className="mt-6">
              <CrossAnalysisChart products={products} />
            </div>

            <div className="mt-6">
              <ProductTable products={products} />
            </div>
          </>
        ) : (
          <EmptyState
            icon="chart"
            title="暂无数据"
            description="上传生意参谋导出的 CSV 或 XLSX 文件，开始分析店铺数据"
          />
        )}
      </main>
    </div>
  );
}
