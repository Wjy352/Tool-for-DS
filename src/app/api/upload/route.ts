import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { upsertStoreData } from '@/lib/db';

const FIELD_PATTERNS: Record<string, RegExp> = {
  product_name: /商品标题|商品名称|产品名称|商品/i,
  gmv: /支付金额|成交金额|销售额|GMV/i,
  visitors: /访客数|商品详情页访客|UV|访客/i,
  buyers: /支付买家数|成交买家数|买家数/i,
  conversion_rate: /支付转化率|转化率/i,
  avg_order_value: /客单价|平均客单价/i,
  favorites: /收藏人数|收藏量|收藏/i,
  cart_adds: /加购人数|加购量|加购/i,
  sales_units: /支付子订单数|支付件数|销量|销售件数/i,
};

function cleanNumber(value: string | number | undefined | null): number {
  if (value === undefined || value === null || value === '' || value === '-') return 0;
  const str = String(value).replace(/[,，]/g, '').replace(/%/g, '').trim();
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

function mapColumns(headers: string[]): Record<string, number> {
  const mapping: Record<string, number> = {};
  for (const [field, pattern] of Object.entries(FIELD_PATTERNS)) {
    const index = headers.findIndex(h => pattern.test(h));
    if (index !== -1) mapping[field] = index;
  }
  return mapping;
}

function parseData(rows: string[][], columnMap: Record<string, number>) {
  return rows.map(row => {
    const product: Record<string, unknown> = {
      product_name: columnMap.product_name !== undefined ? (row[columnMap.product_name] || '未知商品') : '未知商品',
      gmv: columnMap.gmv !== undefined ? cleanNumber(row[columnMap.gmv]) : 0,
      visitors: columnMap.visitors !== undefined ? cleanNumber(row[columnMap.visitors]) : 0,
      buyers: columnMap.buyers !== undefined ? cleanNumber(row[columnMap.buyers]) : 0,
      conversion_rate: columnMap.conversion_rate !== undefined ? cleanNumber(row[columnMap.conversion_rate]) : 0,
      avg_order_value: columnMap.avg_order_value !== undefined ? cleanNumber(row[columnMap.avg_order_value]) : 0,
      favorites: columnMap.favorites !== undefined ? cleanNumber(row[columnMap.favorites]) : 0,
      cart_adds: columnMap.cart_adds !== undefined ? cleanNumber(row[columnMap.cart_adds]) : 0,
    };

    if (product.conversion_rate as number > 1 && (product.conversion_rate as number) <= 100) {
      // Already percentage
    } else if ((product.visitors as number) > 0 && (product.buyers as number) > 0) {
      product.conversion_rate = ((product.buyers as number) / (product.visitors as number)) * 100;
    }

    if ((product.avg_order_value as number) === 0 && (product.gmv as number) > 0 && (product.buyers as number) > 0) {
      product.avg_order_value = (product.gmv as number) / (product.buyers as number);
    }

    return product;
  });
}

function calculateMetrics(products: Record<string, unknown>[]) {
  const totals = products.reduce<{ gmv: number; visitors: number; buyers: number; favorites: number; cart_adds: number }>(
    (acc, p) => ({
      gmv: acc.gmv + Number(p.gmv || 0),
      visitors: acc.visitors + Number(p.visitors || 0),
      buyers: acc.buyers + Number(p.buyers || 0),
      favorites: acc.favorites + Number(p.favorites || 0),
      cart_adds: acc.cart_adds + Number(p.cart_adds || 0),
    }),
    { gmv: 0, visitors: 0, buyers: 0, favorites: 0, cart_adds: 0 }
  );

  return {
    gmv: totals.gmv,
    visitors: totals.visitors,
    buyers: totals.buyers,
    conversion_rate: totals.visitors > 0 ? (totals.buyers / totals.visitors) * 100 : 0,
    avg_order_value: totals.buyers > 0 ? totals.gmv / totals.buyers : 0,
    favorites: totals.favorites,
    cart_adds: totals.cart_adds,
  };
}

function detectImportSource(colMap: Record<string, number>): string {
  const hasTraffic = colMap.visitors !== undefined || colMap.favorites !== undefined || colMap.cart_adds !== undefined;
  const hasTransaction = colMap.gmv !== undefined || colMap.buyers !== undefined || colMap.conversion_rate !== undefined;
  if (hasTraffic && hasTransaction) return 'full';
  if (hasTraffic) return 'traffic';
  if (hasTransaction) return 'transaction';
  return 'full';
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const userId = formData.get('userId') as string;

    if (!file || !userId) {
      return NextResponse.json({ error: 'Missing file or userId' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const fileName = file.name || '';

    // CSV 文本文件用 type: 'string' 避免 UTF-8 编码问题
    // XLSX 二进制文件用 type: 'array'
    const isCsv = fileName.toLowerCase().endsWith('.csv');
    let workbook;
    if (isCsv) {
      const text = new TextDecoder('utf-8').decode(bytes);
      workbook = XLSX.read(text, { type: 'string' });
    } else {
      workbook = XLSX.read(bytes, { type: 'array' });
    }
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    const jsonData = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 });
    if (jsonData.length < 2) {
      return NextResponse.json({ error: 'File is empty or has no data rows' }, { status: 400 });
    }

    const headers = jsonData[0].map(h => String(h));
    const columnMap = mapColumns(headers);
    const rows = jsonData.slice(1).map(row => row.map(cell => String(cell ?? '')));
    const products = parseData(rows, columnMap);
    const metrics = calculateMetrics(products);

    const today = new Date().toISOString().split('T')[0];
    const importBatch = `${today}-${Date.now()}`;
    const importSource = detectImportSource(columnMap);

    const { row, isUpdate } = await upsertStoreData({
      user_id: userId,
      import_date: today,
      import_batch: importBatch,
      import_source: importSource,
      source_file: file.name || 'unknown',
      metrics,
      products,
    });

    return NextResponse.json({
      success: true,
      id: row.id,
      importSource,
      isUpdate,
      metrics,
      productCount: products.length,
    });
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
