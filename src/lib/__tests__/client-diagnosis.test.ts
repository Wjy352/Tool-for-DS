import { describe, it, expect } from 'vitest';
import { runDiagnosis } from '../client-diagnosis';

const baseMetrics = {
  gmv: 125000,
  visitors: 5000,
  buyers: 200,
  conversion_rate: 4.0,
  avg_order_value: 625,
  favorites: 300,
  cart_adds: 600,
};

const baseProducts = [
  { product_name: '商品A', gmv: 25000, visitors: 1000, conversion_rate: 4.5, buyers: 45, sales_units: 60 },
  { product_name: '商品B', gmv: 22000, visitors: 900, conversion_rate: 4.0, buyers: 36, sales_units: 50 },
  { product_name: '商品C', gmv: 20000, visitors: 800, conversion_rate: 3.5, buyers: 28, sales_units: 40 },
  { product_name: '商品D', gmv: 18000, visitors: 700, conversion_rate: 3.0, buyers: 21, sales_units: 30 },
  { product_name: '商品E', gmv: 15000, visitors: 600, conversion_rate: 2.8, buyers: 17, sales_units: 25 },
  { product_name: '商品F', gmv: 13000, visitors: 500, conversion_rate: 2.5, buyers: 13, sales_units: 20 },
  { product_name: '商品G', gmv: 12000, visitors: 500, conversion_rate: 2.0, buyers: 10, sales_units: 15 },
];

describe('runDiagnosis', () => {
  it('detects no issues on healthy data', () => {
    const diags = runDiagnosis({ metrics: baseMetrics, products: baseProducts });
    expect(diags).toHaveLength(0);
  });

  it('detects low conversion rate', () => {
    const diags = runDiagnosis({
      metrics: { ...baseMetrics, conversion_rate: 0.5 },
      products: baseProducts,
    });
    expect(diags.some(d => d.type === 'conversion')).toBe(true);
  });

  it('detects low visitors', () => {
    const diags = runDiagnosis({
      metrics: { ...baseMetrics, visitors: 500 },
      products: baseProducts,
    });
    expect(diags.some(d => d.type === 'traffic')).toBe(true);
  });

  it('detects high concentration', () => {
    const diags = runDiagnosis({
      metrics: { ...baseMetrics, gmv: 100000 },
      products: [
        { product_name: '垄断商品', gmv: 80000, visitors: 3000, conversion_rate: 5, buyers: 150, sales_units: 200 },
        { product_name: '其他商品B', gmv: 10000, visitors: 500, conversion_rate: 2, buyers: 10, sales_units: 15 },
        { product_name: '其他商品C', gmv: 10000, visitors: 500, conversion_rate: 2, buyers: 10, sales_units: 15 },
      ],
    });
    expect(diags.some(d => d.type === 'product' && d.message.includes('头部集中'))).toBe(true);
  });

  it('detects visitor decline with history', () => {
    const diags = runDiagnosis({
      metrics: { ...baseMetrics },
      products: baseProducts,
      history: [
        { date: '2026-06-17', metrics: { ...baseMetrics, visitors: 3000 } },
        { date: '2026-06-16', metrics: { ...baseMetrics, visitors: 5000 } },
      ],
    });
    expect(diags.some(d => d.type === 'traffic' && d.message.includes('下降'))).toBe(true);
  });

  it('detects top1 dominance', () => {
    const diags = runDiagnosis({
      metrics: { ...baseMetrics, gmv: 100000 },
      products: [
        { product_name: '爆款商品', gmv: 60000, visitors: 2000, conversion_rate: 5, buyers: 100, sales_units: 150 },
        { product_name: '普通商品B', gmv: 20000, visitors: 800, conversion_rate: 3, buyers: 24, sales_units: 30 },
        { product_name: '普通商品C', gmv: 20000, visitors: 800, conversion_rate: 3, buyers: 24, sales_units: 30 },
      ],
    });
    expect(diags.some(d => d.type === 'product' && d.message.includes('单一商品依赖'))).toBe(true);
  });

  it('detects dead stock products', () => {
    const diags = runDiagnosis({
      metrics: { ...baseMetrics },
      products: [
        { product_name: '有销量商品', gmv: 50000, visitors: 2000, conversion_rate: 5, buyers: 100, sales_units: 150 },
        { product_name: '滞销A', gmv: 0, visitors: 10, conversion_rate: 0, buyers: 0, sales_units: 0 },
        { product_name: '滞销B', gmv: 0, visitors: 5, conversion_rate: 0, buyers: 0, sales_units: 0 },
        { product_name: '滞销C', gmv: 0, visitors: 8, conversion_rate: 0, buyers: 0, sales_units: 0 },
        { product_name: '滞销D', gmv: 0, visitors: 3, conversion_rate: 0, buyers: 0, sales_units: 0 },
        { product_name: '滞销E', gmv: 0, visitors: 2, conversion_rate: 0, buyers: 0, sales_units: 0 },
      ],
    });
    expect(diags.some(d => d.type === 'product' && d.message.includes('滞销'))).toBe(true);
  });

  it('returns empty array for no data', () => {
    const diags = runDiagnosis({ metrics: baseMetrics, products: [] });
    expect(diags).toHaveLength(0);
  });
});
