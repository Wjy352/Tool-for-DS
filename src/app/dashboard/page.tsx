'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { getAuth, getCloudBase } from '@/lib/cloudbase';
import { useRouter } from 'next/navigation';
import { Calendar, Package, Clock, LogOut, Download, Trash2 } from 'lucide-react';
import { exportPDF } from '@/lib/export-pdf';
import { getStoreData, upsertStoreData, getDiagnostics, insertDiagnostics } from '@/lib/client-db';
import { parseFile } from '@/lib/client-parser';
import { runDiagnosis } from '@/lib/client-diagnosis';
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
  const [isDemo, setIsDemo] = useState(false);
  const router = useRouter();

  const filteredHistory = useMemo(() => {
    if (dateRange === 'all' || history.length === 0) return history;
    const now = new Date();
    const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90;
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    return history.filter(h => h.date >= cutoff);
  }, [history, dateRange]);

  const availableDates = useMemo(() => {
    return [...new Set(history.map(h => h.date))].sort();
  }, [history]);

  const fetchData = useCallback(async (uid: string) => {
    setLoading(true);
    try {
      const data = await getStoreData(uid, 30);
      if (data.length > 0) {
        const latest = data[0];
        setMetrics(latest.metrics as unknown as Metrics);
        setProducts((latest.products || []).slice(0, 10) as unknown as Product[]);
        setHistory(data.map(d => ({ date: d.import_date, metrics: d.metrics as unknown as Metrics })));
      } else {
        setMetrics(null);
        setProducts([]);
        setHistory([]);
      }
      const diags = await getDiagnostics(uid, null, 50);
      setDiagnoses((diags as unknown as Diagnosis[]).slice(0, 5));
    } catch (err) {
      console.error('Failed to load data:', err);
      setMetrics(null);
      setProducts([]);
      setHistory([]);
      setDiagnoses([]);
    }
    setLoading(false);
  }, []);

  // 初始化：CloudBase 已登录则加载数据，否则 demo 模式
  useEffect(() => {
    let cancelled = false;

    // 快速体验：清除旧 demo 数据防止数据泄露
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('demo') === '1') {
        localStorage.removeItem('pdd_store_data');
        localStorage.removeItem('pdd_diagnostics');
        // 清除 URL 中的 demo 参数，避免刷新后再次清除
        if (window.history.replaceState) {
          window.history.replaceState({}, '', window.location.pathname);
        }
      }
    }

    const tryAuth = async () => {
      try {
        const auth = getAuth();
        const state = await auth.getLoginState();
        if (cancelled) return;
        if (state && state.user && state.user.uid) {
          const uid = state.user.uid;
          setUserId(uid);
          setIsDemo(false);
          fetchData(uid);
          return;
        }
      } catch {
        console.warn('CloudBase 未登录，使用离线体验模式');
      }
      // 未登录 → demo
      if (!cancelled) {
        setUserId('demo-user');
        setIsDemo(true);
        fetchData('demo-user');
      }
    };

    tryAuth();
    return () => { cancelled = true; };
  }, [fetchData]);

  // AI 报告：通过云函数获取
  useEffect(() => {
    if (!metrics || !userId) return;
    if (isDemo) {
      setAiNotice('AI 智能诊断需要登录后使用。请注册账号并登录，即可自动生成 AI 分析报告。');
      setAiLoading(false);
      setAiReport(null);
      setAiError(null);
      return;
    }

    let cancelled = false;
    setAiLoading(true);
    setAiError(null);
    setAiNotice(null);

    const app = getCloudBase();
    app
      .callFunction({
        name: 'ai-diagnosis',
        data: { metrics, products, diagnoses },
      })
      .then((res: { result?: { notice?: string; error?: string; report?: string } }) => {
        if (cancelled) return;
        const data = res.result || res;
        if ((data as { notice?: string }).notice) {
          setAiNotice((data as { notice: string }).notice);
        } else if ((data as { error?: string }).error) {
          setAiError((data as { error: string }).error || '');
        } else if ((data as { report?: string }).report) {
          setAiReport((data as { report: string }).report || '');
        } else {
          setAiError('未能生成 AI 报告');
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setAiError('AI 服务请求失败：' + (err.message || '未知错误'));
      })
      .finally(() => {
        if (!cancelled) setAiLoading(false);
      });

    return () => { cancelled = true; };
  }, [metrics, diagnoses, products, userId, isDemo]);

  const handleFileUpload = useCallback(async (file: File) => {
    if (!userId) return;
    setUploading(true);
    try {
      const { products: parsedProducts, metrics: parsedMetrics, importSource, productCount } = await parseFile(file);
      const today = new Date().toISOString().split('T')[0];
      const importBatch = `${today}-${Date.now()}`;
      const { row, isUpdate } = await upsertStoreData({
        user_id: userId,
        import_date: today,
        import_batch: importBatch,
        import_source: importSource,
        source_file: file.name || 'unknown',
        metrics: parsedMetrics,
        products: parsedProducts,
      });
      const allData = await getStoreData(userId, 30);
      const historyForDiag = allData.map(d => ({ date: d.import_date, metrics: d.metrics }));
      const diags = runDiagnosis({
        metrics: parsedMetrics,
        products: parsedProducts,
        history: historyForDiag,
      });
      if (diags.length > 0) {
        await insertDiagnostics(
          diags.map(d => ({
            user_id: userId,
            store_data_id: row.id,
            diagnosis_type: d.type,
            severity: d.severity,
            message: d.message,
            recommendation: d.recommendation,
          }))
        );
      }
      fetchData(userId);
      return { isUpdate, importSource, productCount };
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

  const handleClearData = () => {
    localStorage.removeItem('pdd_store_data');
    localStorage.removeItem('pdd_diagnostics');
    setMetrics(null);
    setProducts([]);
    setDiagnoses([]);
    setHistory([]);
  };

  const handleLogout = async () => {
    try {
      const auth = getAuth();
      await auth.signOut();
    } catch { /* 忽略 */ }
    router.push('/auth/login');
  };

  if (loading) return <DashboardSkeleton />;

  const hasData = metrics !== null;

  return (
    <div className="min-h-screen bg-gray-50" suppressHydrationWarning>
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex justify-between items-center">
          <div className="flex items-center gap-2 sm:gap-3">
            <h1 className="text-base sm:text-lg font-bold text-gray-900">电商数据分析仪表盘</h1>
            {hasData && !isDemo && (
              <span className="hidden sm:inline text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium">
                已连接
              </span>
            )}
            {isDemo && (
              <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                临时会话
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {hasData && isDemo && (
              <button
                onClick={handleClearData}
                className="flex items-center gap-1.5 text-xs sm:text-sm text-red-500 hover:text-red-600 transition-colors px-2 py-1 rounded-lg hover:bg-red-50"
                title="清除所有临时数据"
              >
                <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">清除数据</span>
              </button>
            )}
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
        <div className="mb-6">
          <FileUpload onUpload={handleFileUpload} uploading={uploading} />
        </div>

        {hasData ? (
          <>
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
              <DateRangeSelector selected={dateRange} onChange={setDateRange} availableDates={availableDates} />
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
              <AIReport report={aiReport} loading={aiLoading} error={aiError} notice={aiNotice} />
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
