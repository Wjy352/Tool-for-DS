// 客户端文件解析 — 原 /api/upload 的解析逻辑移至浏览器端运行
import * as XLSX from 'xlsx';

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
      sales_units: columnMap.sales_units !== undefined ? cleanNumber(row[columnMap.sales_units]) : 0,
    };

    if ((product.conversion_rate as number) > 1 && (product.conversion_rate as number) <= 100) {
      // 已是百分比
    } else if ((product.visitors as number) > 0 && (product.buyers as number) > 0) {
      product.conversion_rate = ((product.buyers as number) / (product.visitors as number)) * 100;
    }

    if ((product.avg_order_value as number) === 0 && (product.gmv as number) > 0 && (product.buyers as number) > 0) {
      product.avg_order_value = (product.gmv as number) / (product.buyers as number);
    }

    return product;
  });
}

export function calculateMetrics(products: Record<string, unknown>[]) {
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

export function detectImportSource(colMap: Record<string, number>): string {
  const hasTraffic = colMap.visitors !== undefined || colMap.favorites !== undefined || colMap.cart_adds !== undefined;
  const hasTransaction = colMap.gmv !== undefined || colMap.buyers !== undefined || colMap.conversion_rate !== undefined;
  if (hasTraffic && hasTransaction) return 'full';
  if (hasTraffic) return 'traffic';
  if (hasTransaction) return 'transaction';
  return 'full';
}

export interface ParseResult {
  products: Record<string, unknown>[];
  metrics: ReturnType<typeof calculateMetrics>;
  importSource: string;
  productCount: number;
}

// 获取 Excel 文件的所有 Sheet 名称（CSV 返回空数组）
export function getSheetNames(file: File): Promise<string[]> {
  return new Promise((resolve, reject) => {
    if (!file.name.toLowerCase().endsWith('.xlsx') && !file.name.toLowerCase().endsWith('.xls')) {
      resolve([]);
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(e.target?.result, { type: 'array' });
        resolve(workbook.SheetNames);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsArrayBuffer(file);
  });
}

// 解析文件，支持指定 Sheet 名称和手动列映射
export function parseFile(
  file: File,
  options?: { sheetName?: string; columnMapping?: Record<string, number> }
): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const fileName = file.name || '';
    const isCsv = fileName.toLowerCase().endsWith('.csv');

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        let workbook;

        if (isCsv) {
          const text = new TextDecoder('utf-8').decode(data as ArrayBuffer);
          workbook = XLSX.read(text, { type: 'string' });
        } else {
          workbook = XLSX.read(data, { type: 'array' });
        }

        // 多 Sheet 支持：使用指定 Sheet 或第一个
        const sheetName = options?.sheetName || workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        if (!sheet) {
          reject(new Error(`Sheet "${sheetName}" 不存在。可用的 Sheet：${workbook.SheetNames.join(', ')}`));
          return;
        }

        // defval: '' 处理合并单元格（展开为空字符串）
        const jsonData = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '' });
        if (jsonData.length < 2) {
          reject(new Error('文件为空或没有数据行'));
          return;
        }

        const headers = jsonData[0].map(h => String(h));

        // 使用手动映射或自动模糊匹配
        const columnMap = options?.columnMapping || mapColumns(headers);
        const mappedCount = Object.keys(columnMap).length;

        if (mappedCount < 2) {
          // 自动匹配失败，提供可用列名供手动映射
          const availableCols = headers.map((h, i) => `${i}: ${h}`).join(', ');
          reject(new Error(
            `自动识别失败，仅匹配到 ${mappedCount} 个字段。\n` +
            `文件列名：[${headers.join(', ')}]\n` +
            `请手动指定列映射关系。`
          ));
          return;
        }

        const rows = jsonData.slice(1).map(row => row.map(cell => String(cell ?? '')));
        const products = parseData(rows, columnMap);
        const metrics = calculateMetrics(products);
        const importSource = detectImportSource(columnMap);

        resolve({ products, metrics, importSource, productCount: products.length });
      } catch (err) {
        reject(err instanceof Error ? err : new Error('文件解析失败'));
      }
    };

    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsArrayBuffer(file);
  });
}

// 尝试预解析文件（返回表头，用于手动列映射 UI）
export function previewHeaders(file: File): Promise<{ sheetNames: string[]; headers: string[] }> {
  return new Promise((resolve, reject) => {
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        let workbook;

        if (isCsv) {
          const text = new TextDecoder('utf-8').decode(data as ArrayBuffer);
          workbook = XLSX.read(text, { type: 'string' });
        } else {
          workbook = XLSX.read(data, { type: 'array' });
        }

        const firstSheet = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheet];
        const jsonData = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '' });

        resolve({
          sheetNames: workbook.SheetNames,
          headers: jsonData.length > 0 ? jsonData[0].map(h => String(h)) : [],
        });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsArrayBuffer(file);
  });
}
