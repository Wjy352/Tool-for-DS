// 客户端数据层 — CloudBase 数据库 + localStorage 回退

import { getDB, getAuth } from '@/lib/cloudbase';

interface StoreRecord {
  id: string;
  user_id: string;
  import_date: string;
  import_batch: string;
  import_source: string;
  source_file: string;
  metrics: Record<string, number>;
  products: Record<string, unknown>[];
  created_at?: string;
}

interface DiagnosisRecord {
  id: string;
  user_id: string;
  store_data_id: string;
  diagnosis_type: string;
  severity: string;
  message: string;
  recommendation: string;
  created_at?: string;
}

export function isDemoUser(userId: string): boolean {
  return userId === 'demo-user';
}

// ---- localStorage 回退（demo 模式） ----

const LS_KEY_DATA = 'pdd_store_data';
const LS_KEY_DIAG = 'pdd_diagnostics';

function lsGet<T>(key: string): T[] {
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
}

function lsSet(key: string, data: unknown) {
  localStorage.setItem(key, JSON.stringify(data));
}

// ---- Store Data ----

export async function getStoreData(userId: string, limit = 30): Promise<StoreRecord[]> {
  if (!isDemoUser(userId)) {
    try {
      const db = getDB();
      const res = await db
        .collection('store_data')
        .where({ user_id: userId })
        .orderBy('import_date', 'desc')
        .limit(limit)
        .get();
      if (res.data && res.data.length > 0) return res.data as StoreRecord[];
    } catch (err) {
      console.warn('CloudBase 数据库不可用，回退本地存储:', err);
    }
  }

  const all = lsGet<StoreRecord>(LS_KEY_DATA).filter(d => d.user_id === userId);
  all.sort((a, b) => new Date(b.import_date).getTime() - new Date(a.import_date).getTime());
  return all.slice(0, limit);
}

export async function upsertStoreData(record: {
  user_id: string;
  import_date: string;
  import_batch: string;
  import_source: string;
  source_file: string;
  metrics: Record<string, number>;
  products: Record<string, unknown>[];
}): Promise<{ row: StoreRecord; isUpdate: boolean }> {
  if (!isDemoUser(record.user_id)) {
    try {
      const db = getDB();
      // 查是否已有同日期同来源的记录
      const res = await db
        .collection('store_data')
        .where({
          user_id: record.user_id,
          import_date: record.import_date,
          import_source: record.import_source,
        })
        .limit(1)
        .get();

      if (res.data && res.data.length > 0) {
        // 覆盖更新
        const existing = res.data[0] as StoreRecord;
        await db.collection('store_data').doc(existing.id).update({
          import_batch: record.import_batch,
          source_file: record.source_file,
          metrics: record.metrics,
          products: record.products,
        });
        return { row: { ...existing, ...record, id: existing.id }, isUpdate: true };
      } else {
        // 新增
        const id = `rec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        await db.collection('store_data').add({
          ...record,
          id,
          created_at: new Date().toISOString(),
        });
        return { row: { ...record, id, created_at: new Date().toISOString() }, isUpdate: false };
      }
    } catch (err) {
      console.warn('CloudBase 数据库不可用，回退本地存储:', err);
    }
  }

  // localStorage 回退
  const all = lsGet<StoreRecord>(LS_KEY_DATA);
  const now = new Date().toISOString();
  const idx = all.findIndex(
    d => d.user_id === record.user_id &&
          d.import_date === record.import_date &&
          d.import_source === record.import_source
  );

  if (idx !== -1) {
    all[idx] = { ...all[idx], ...record, created_at: now };
    lsSet(LS_KEY_DATA, all);
    return { row: all[idx], isUpdate: true };
  }

  const row: StoreRecord = { ...record, id: `local-${Date.now()}`, created_at: now };
  all.unshift(row);
  lsSet(LS_KEY_DATA, all);
  return { row, isUpdate: false };
}

// ---- Diagnostics ----

export async function getDiagnostics(userId: string, storeDataId?: string | null, limit = 50): Promise<DiagnosisRecord[]> {
  if (!isDemoUser(userId)) {
    try {
      const db = getDB();
      let query: Record<string, unknown> = { user_id: userId };
      if (storeDataId) query.store_data_id = storeDataId;

      const res = await db
        .collection('diagnostics')
        .where(query)
        .orderBy('created_at', 'desc')
        .limit(limit)
        .get();
      if (res.data && res.data.length > 0) return res.data as DiagnosisRecord[];
    } catch (err) {
      console.warn('CloudBase 数据库不可用，回退本地存储:', err);
    }
  }

  let all = lsGet<DiagnosisRecord>(LS_KEY_DIAG).filter(d => d.user_id === userId);
  if (storeDataId) all = all.filter(d => d.store_data_id === storeDataId);
  all.sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime());
  return all.slice(0, limit);
}

export async function insertDiagnostics(
  records: {
    user_id: string;
    store_data_id: string;
    diagnosis_type: string;
    severity: string;
    message: string;
    recommendation: string;
  }[]
): Promise<DiagnosisRecord[]> {
  if (records.length === 0) return [];

  const userId = records[0].user_id;

  if (!isDemoUser(userId)) {
    try {
      const db = getDB();
      // CloudBase 不支持批量插入，逐条添加
      const results: DiagnosisRecord[] = [];
      for (const r of records) {
        const id = `diag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const row: DiagnosisRecord = {
          ...r,
          id,
          created_at: new Date().toISOString(),
        };
        await db.collection('diagnostics').add(row);
        results.push(row);
      }
      return results;
    } catch (err) {
      console.warn('CloudBase 数据库不可用，回退本地存储:', err);
    }
  }

  const all = lsGet<DiagnosisRecord>(LS_KEY_DIAG);
  const now = new Date().toISOString();
  const rows = records.map((r, i) => ({
    ...r,
    id: `diag-${Date.now()}-${i}`,
    created_at: now,
  }));
  all.unshift(...rows);
  lsSet(LS_KEY_DIAG, all);
  return rows;
}
