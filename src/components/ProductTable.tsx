'use client';

import { useState, useMemo } from 'react';
import { Search, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/format';

interface Product {
  product_name: string;
  gmv: number;
  visitors: number;
  conversion_rate: number;
  avg_order_value: number;
}

interface ProductTableProps {
  products: Product[];
}

type SortField = 'product_name' | 'gmv' | 'visitors' | 'conversion_rate' | 'avg_order_value';
type SortDir = 'asc' | 'desc';

interface Column {
  field: SortField;
  label: string;
  align: 'left' | 'right';
  render: (p: Product) => string;
  sortable: boolean;
}

const columns: Column[] = [
  { field: 'product_name',     label: '商品名称', align: 'left',  render: p => p.product_name, sortable: true },
  { field: 'gmv',              label: '销售额',   align: 'right', render: p => formatCurrency(p.gmv), sortable: true },
  { field: 'visitors',         label: '访客数',   align: 'right', render: p => formatNumber(p.visitors), sortable: true },
  { field: 'conversion_rate',  label: '转化率',   align: 'right', render: p => formatPercent(p.conversion_rate), sortable: true },
  { field: 'avg_order_value',  label: '客单价',   align: 'right', render: p => formatCurrency(p.avg_order_value), sortable: true },
];

export default function ProductTable({ products }: ProductTableProps) {
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('gmv');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const filtered = useMemo(() => {
    let list = [...products];

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(p => p.product_name.toLowerCase().includes(q));
    }

    list.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortDir === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });

    return list;
  }, [products, search, sortField, sortDir]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 inline ml-1 text-gray-300" />;
    return sortDir === 'asc'
      ? <ArrowUp className="w-3 h-3 inline ml-1 text-blue-500" />
      : <ArrowDown className="w-3 h-3 inline ml-1 text-blue-500" />;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm card-hover overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold text-gray-700 whitespace-nowrap">
          商品明细 <span className="text-gray-400 font-normal">({filtered.length})</span>
        </h3>
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="搜索商品..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400 text-sm">
          没有匹配的商品
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50/50">
                {columns.map(col => (
                  <th
                    key={col.field}
                    className={`px-4 py-3 text-xs font-medium text-gray-500 whitespace-nowrap ${col.sortable ? 'cursor-pointer select-none hover:text-gray-700' : ''}`}
                    style={{ textAlign: col.align }}
                    onClick={() => col.sortable && handleSort(col.field)}
                  >
                    {col.label}
                    {col.sortable && <SortIcon field={col.field} />}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((p, i) => (
                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                  {columns.map(col => (
                    <td
                      key={col.field}
                      className={`px-4 py-3 text-sm ${col.align === 'right' ? 'text-right tabular-nums' : 'text-gray-900'}`}
                    >
                      {col.render(p)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
