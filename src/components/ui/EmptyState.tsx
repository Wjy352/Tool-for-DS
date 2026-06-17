'use client';

import { BarChart3, Upload, Search } from 'lucide-react';

const icons = { chart: BarChart3, upload: Upload, search: Search };

interface EmptyStateProps {
  icon?: 'chart' | 'upload' | 'search';
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}

export default function EmptyState({ icon = 'chart', title, description, action }: EmptyStateProps) {
  const Icon = icons[icon];

  return (
    <div className="text-center py-20">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>
      <p className="text-lg font-semibold text-gray-700 mb-1">{title}</p>
      <p className="text-sm text-gray-500 mb-6 max-w-sm mx-auto">{description}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Upload className="w-4 h-4" />
          {action.label}
        </button>
      )}
    </div>
  );
}
