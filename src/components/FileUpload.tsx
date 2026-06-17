'use client';

import { useState, useCallback, useRef } from 'react';
import { Upload, FileSpreadsheet, Loader2, RefreshCw, CheckCircle } from 'lucide-react';

interface UploadResult {
  isUpdate: boolean;
  importSource: string;
  productCount: number;
}

interface FileUploadProps {
  onUpload: (file: File) => Promise<UploadResult | void>;
  uploading: boolean;
  accept?: string;
}

const SOURCE_LABELS: Record<string, string> = {
  full: '全量数据',
  traffic: '流量数据',
  transaction: '交易数据',
};

export default function FileUpload({ onUpload, uploading, accept = '.csv,.xlsx,.xls' }: FileUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const [lastResult, setLastResult] = useState<UploadResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setFileName(file.name);
    const result = await onUpload(file);
    if (result) setLastResult(result);
  }, [onUpload]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const sourceLabel = lastResult ? SOURCE_LABELS[lastResult.importSource] || '数据' : '数据';

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => !uploading && inputRef.current?.click()}
      className={`
        relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
        transition-all duration-200
        ${dragOver
          ? 'border-blue-400 bg-blue-50 shadow-md'
          : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'}
        ${uploading ? 'pointer-events-none opacity-60' : ''}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        className="hidden"
        disabled={uploading}
      />

      {uploading ? (
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
          <p className="text-sm text-gray-600">正在解析文件...</p>
          {fileName && <p className="text-xs text-gray-400">{fileName}</p>}
        </div>
      ) : fileName ? (
        <div className="flex flex-col items-center gap-2">
          <div className="relative">
            <FileSpreadsheet className="w-10 h-10 text-green-500" />
            {lastResult && (
              <span className="absolute -bottom-1 -right-1">
                {lastResult.isUpdate
                  ? <RefreshCw className="w-4 h-4 text-amber-500 bg-white rounded-full" />
                  : <CheckCircle className="w-4 h-4 text-green-500 bg-white rounded-full" />
                }
              </span>
            )}
          </div>
          <p className="text-sm font-medium text-gray-700">{fileName}</p>
          {lastResult && (
            <div className="flex items-center gap-2 text-xs">
              <span className={`px-1.5 py-0.5 rounded-full font-medium ${
                lastResult.isUpdate
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-green-50 text-green-700'
              }`}>
                {lastResult.isUpdate ? '已更新' : '已上传'}
              </span>
              <span className="text-gray-400">·</span>
              <span className="text-gray-500">{sourceLabel}</span>
              <span className="text-gray-400">·</span>
              <span className="text-gray-500">{lastResult.productCount} 个商品</span>
            </div>
          )}
          <p className="text-xs text-gray-400">拖放新文件或点击更换</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <Upload className="w-10 h-10 text-gray-300" />
          <p className="text-sm font-medium text-gray-600">拖放文件到此处，或点击选择</p>
          <p className="text-xs text-gray-400">支持 CSV、XLSX 格式的生意参谋导出文件</p>
        </div>
      )}
    </div>
  );
}
