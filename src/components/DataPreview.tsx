'use client';

import { useState, useEffect } from 'react';
import { Eye, AlertTriangle, Layers, ChevronRight } from 'lucide-react';
import { previewHeaders } from '@/lib/client-parser';

interface DataPreviewProps {
  file: File | null;
  onSheetSelect?: (sheetName: string) => void;
}

export default function DataPreview({ file, onSheetSelect }: DataPreviewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [detectedFields, setDetectedFields] = useState<string[]>([]);

  useEffect(() => {
    if (!file) return;
    setLoading(true);
    setError(null);

    previewHeaders(file)
      .then(({ sheetNames: sheets, headers: hdrs }) => {
        setSheetNames(sheets);
        setSelectedSheet(sheets[0] || '');
        setHeaders(hdrs);

        // 检测匹配到的字段
        const patterns: Record<string, RegExp> = {
          商品名称: /商品标题|商品名称|产品名称|商品/i,
          销售额: /支付金额|成交金额|销售额|GMV/i,
          访客数: /访客数|商品详情页访客|UV|访客/i,
          买家数: /支付买家数|成交买家数|买家数/i,
          转化率: /支付转化率|转化率/i,
          客单价: /客单价|平均客单价/i,
          收藏数: /收藏人数|收藏量|收藏/i,
          加购数: /加购人数|加购量|加购/i,
          销量: /支付子订单数|支付件数|销量|销售件数/i,
        };

        const detected: string[] = [];
        for (const [label, pattern] of Object.entries(patterns)) {
          if (hdrs.some(h => pattern.test(h))) detected.push(label);
        }
        setDetectedFields(detected);
      })
      .catch(err => setError(err instanceof Error ? err.message : '预览失败'))
      .finally(() => setLoading(false));
  }, [file]);

  if (!file) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <div className="flex items-center gap-2 mb-4">
        <Eye className="w-4 h-4 text-blue-600" />
        <h3 className="text-sm font-semibold text-gray-700">数据预览</h3>
        <span className="text-xs text-gray-400">{file.name}</span>
      </div>

      {loading && (
        <div className="text-center py-6 text-gray-400 text-sm">正在解析文件...</div>
      )}

      {error && (
        <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-amber-800">
            <p className="font-medium mb-1">解析可能存在问题</p>
            <p className="text-amber-700">{error}</p>
            <p className="text-xs text-amber-600 mt-2">
              如果文件格式特殊，请尝试在生意参谋中重新导出（建议使用 Excel .xlsx 格式）。
            </p>
          </div>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* 多 Sheet 切换 */}
          {sheetNames.length > 1 && (
            <div className="mb-3">
              <div className="text-xs text-gray-500 mb-1.5 flex items-center gap-1">
                <Layers className="w-3 h-3" />
                工作表
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sheetNames.map(name => (
                  <button
                    key={name}
                    onClick={() => {
                      setSelectedSheet(name);
                      onSheetSelect?.(name);
                    }}
                    className={`text-xs px-2.5 py-1 rounded-md transition-colors ${
                      selectedSheet === name
                        ? 'bg-blue-100 text-blue-700 font-medium'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 检测到的字段 */}
          {detectedFields.length > 0 && (
            <div className="mb-3">
              <div className="text-xs text-gray-500 mb-1.5">自动识别字段</div>
              <div className="flex flex-wrap gap-1.5">
                {detectedFields.map(f => (
                  <span key={f} className="inline-flex items-center gap-0.5 text-xs px-2 py-1 bg-green-50 text-green-700 rounded-md">
                    <ChevronRight className="w-3 h-3" />
                    {f}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 表头列表 */}
          {headers.length > 0 && (
            <div>
              <div className="text-xs text-gray-500 mb-1.5">文件表头（{headers.length} 列）</div>
              <div className="flex flex-wrap gap-1">
                {headers.map((h, i) => (
                  <span key={i} className="text-xs px-2 py-0.5 bg-gray-50 text-gray-500 rounded border border-gray-100">
                    {h}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
