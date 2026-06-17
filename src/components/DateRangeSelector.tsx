'use client';

import { Calendar, ChevronDown } from 'lucide-react';

type RangeKey = '7d' | '30d' | '90d' | 'all';

interface RangeOption {
  key: RangeKey;
  label: string;
}

const RANGES: RangeOption[] = [
  { key: '7d', label: '近 7 天' },
  { key: '30d', label: '近 30 天' },
  { key: '90d', label: '近 90 天' },
  { key: 'all', label: '全部' },
];

interface DateRangeSelectorProps {
  selected: RangeKey;
  onChange: (range: RangeKey) => void;
  availableDates?: string[]; // 有数据的所有日期
}

export default function DateRangeSelector({ selected, onChange, availableDates }: DateRangeSelectorProps) {
  const dateRange = availableDates && availableDates.length >= 2
    ? `${availableDates[availableDates.length - 1]} ~ ${availableDates[0]}`
    : null;

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      {/* 日期范围标签 */}
      {dateRange && (
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-gray-500">
          <Calendar className="w-3.5 h-3.5" />
          <span>{dateRange}</span>
        </div>
      )}

      {/* 快捷筛选按钮组 */}
      <div className="flex bg-gray-100 rounded-lg p-0.5">
        {RANGES.map(r => (
          <button
            key={r.key}
            onClick={() => onChange(r.key)}
            className={`
              px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium rounded-md transition-all whitespace-nowrap
              ${selected === r.key
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
              }
            `}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );
}
