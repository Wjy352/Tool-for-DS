'use client';

import { useState } from 'react';
import { AlertTriangle, AlertCircle, Info, ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react';

interface Diagnosis {
  type: string;
  severity: 'high' | 'medium' | 'low';
  message: string;
  recommendation: string;
}

interface DiagnosisPanelProps {
  diagnoses: Diagnosis[];
}

const severityConfig = {
  high: {
    icon: AlertTriangle,
    cardClass: 'border-l-4 border-l-red-500 bg-red-50/60',
    textClass: 'text-red-800',
    badgeClass: 'bg-red-100 text-red-700',
    label: '高优先级',
  },
  medium: {
    icon: AlertCircle,
    cardClass: 'border-l-4 border-l-amber-500 bg-amber-50/60',
    textClass: 'text-amber-800',
    badgeClass: 'bg-amber-100 text-amber-700',
    label: '中优先级',
  },
  low: {
    icon: Info,
    cardClass: 'border-l-4 border-l-green-500 bg-green-50/60',
    textClass: 'text-green-800',
    badgeClass: 'bg-green-100 text-green-700',
    label: '低优先级',
  },
};

function DiagnosisCard({ diagnosis }: { diagnosis: Diagnosis }) {
  const [expanded, setExpanded] = useState(false);
  const config = severityConfig[diagnosis.severity];
  const Icon = config.icon;

  return (
    <div
      className={`p-4 rounded-r-lg cursor-pointer transition-all duration-200 ${config.cardClass} hover:shadow-sm`}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${config.textClass}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${config.badgeClass}`}>
              {config.label}
            </span>
            <span className={`font-medium text-sm ${config.textClass}`}>{diagnosis.message}</span>
          </div>
          <div className={`mt-2 text-sm text-gray-600 leading-relaxed transition-all duration-200 ${expanded ? 'block' : 'hidden'}`}>
            {diagnosis.recommendation}
          </div>
        </div>
        <div className="flex-shrink-0 text-gray-400">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </div>
    </div>
  );
}

export default function DiagnosisPanel({ diagnoses }: DiagnosisPanelProps) {
  if (diagnoses.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm card-hover mb-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">诊断结果</h3>
        <div className="text-center py-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 mb-3">
            <ShieldCheck className="w-7 h-7 text-green-600" />
          </div>
          <p className="text-base font-medium text-green-700">店铺运营状况良好</p>
          <p className="text-sm text-gray-500 mt-1">未发现明显问题</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm card-hover mb-6">
      <div className="flex items-center gap-2 mb-4">
        <h3 className="text-sm font-semibold text-gray-700">诊断结果</h3>
        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{diagnoses.length} 项</span>
      </div>
      <div className="space-y-2.5">
        {diagnoses.map((d, i) => (
          <DiagnosisCard key={i} diagnosis={d} />
        ))}
      </div>
    </div>
  );
}
