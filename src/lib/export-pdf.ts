import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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

interface ExportData {
  metrics: Metrics;
  products: Product[];
  diagnoses: Diagnosis[];
  dateRange?: string;
}

function fmt(v: number, decimals = 2): string {
  if (v >= 10000) return (v / 10000).toFixed(decimals) + '万';
  return v.toFixed(decimals);
}

export function exportPDF(data: ExportData) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const { metrics, products, diagnoses } = data;
  let y = 20;

  // 标题
  doc.setFontSize(18);
  doc.setTextColor(30, 41, 59);
  doc.text('电商数据分析报告', 20, y);
  y += 8;

  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  const date = new Date().toLocaleDateString('zh-CN');
  doc.text(`生成日期：${date}`, 20, y);
  y += 12;

  // 分割线
  doc.setDrawColor(229, 231, 235);
  doc.line(20, y, 190, y);
  y += 8;

  // 核心指标表
  doc.setFontSize(13);
  doc.setTextColor(30, 41, 59);
  doc.text('核心指标', 20, y);
  y += 6;

  autoTable(doc, {
    startY: y,
    head: [['指标', '数值']],
    body: [
      ['GMV（销售额）', `¥${fmt(metrics.gmv)}`],
      ['访客数', fmt(metrics.visitors, 0)],
      ['支付买家数', fmt(metrics.buyers, 0)],
      ['支付转化率', `${(metrics.conversion_rate || 0).toFixed(2)}%`],
      ['客单价', `¥${fmt(metrics.avg_order_value)}`],
      ['加购人数', fmt(metrics.cart_adds || 0, 0)],
      ['收藏人数', fmt(metrics.favorites || 0, 0)],
    ],
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [99, 102, 241], textColor: 255, fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 60 }, 1: { cellWidth: 60, halign: 'right' } },
    margin: { left: 20 },
    theme: 'grid',
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // 诊断结果
  if (diagnoses.length > 0) {
    doc.setFontSize(13);
    doc.setTextColor(30, 41, 59);
    doc.text('诊断结果', 20, y);
    y += 6;

    autoTable(doc, {
      startY: y,
      head: [['严重程度', '诊断内容', '优化建议']],
      body: diagnoses.map(d => [
        d.severity === 'high' ? '严重' : d.severity === 'medium' ? '中等' : '轻微',
        d.message,
        d.recommendation,
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [239, 68, 68], textColor: 255, fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 18, halign: 'center' },
        1: { cellWidth: 62 },
        2: { cellWidth: 80 },
      },
      margin: { left: 20 },
      theme: 'grid',
      rowPageBreak: 'avoid',
    });

    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  }

  // 商品排行表
  if (products.length > 0) {
    const sorted = [...products].sort((a, b) => (b.gmv || 0) - (a.gmv || 0)).slice(0, 20);

    doc.setFontSize(13);
    doc.setTextColor(30, 41, 59);
    doc.text('商品排行榜（TOP 20）', 20, y);
    y += 6;

    autoTable(doc, {
      startY: y,
      head: [['排名', '商品名称', 'GMV', '访客数', '转化率', '客单价']],
      body: sorted.map((p, i) => [
        String(i + 1),
        p.product_name.length > 15 ? p.product_name.slice(0, 15) + '...' : p.product_name,
        `¥${fmt(p.gmv || 0)}`,
        fmt(p.visitors || 0, 0),
        `${(p.conversion_rate || 0).toFixed(2)}%`,
        `¥${fmt(p.avg_order_value || 0)}`,
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [16, 185, 129], textColor: 255, fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 50 },
        2: { cellWidth: 28, halign: 'right' },
        3: { cellWidth: 22, halign: 'right' },
        4: { cellWidth: 22, halign: 'right' },
        5: { cellWidth: 28, halign: 'right' },
      },
      margin: { left: 20 },
      theme: 'grid',
      rowPageBreak: 'avoid',
    });
  }

  // 页脚
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(156, 163, 175);
    doc.text(
      `PDD 电商数据分析仪表盘 | 第 ${i}/${pageCount} 页`,
      105,
      290,
      { align: 'center' }
    );
  }

  doc.save(`电商数据分析报告-${date}.pdf`);
}
