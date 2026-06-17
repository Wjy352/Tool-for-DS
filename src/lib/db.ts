// 数据库访问层 — Supabase (service_role) 优先，内存回退
// 所有 API 路由通过此模块读写数据，不再直接调用 memoryStore 或 Supabase

import { getServiceSupabase, hasServiceRole } from '@/lib/supabase';
import { memoryStore, isDemoUser } from '@/lib/memory-store';

// ---- store_data ----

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

export async function getStoreData(userId: string, limit = 30) {
  if (hasServiceRole() && !isDemoUser(userId)) {
    try {
      const supabase = getServiceSupabase();
      const { data, error } = await supabase
        .from('store_data')
        .select('*')
        .eq('user_id', userId)
        .order('import_date', { ascending: false })
        .limit(limit);

      if (!error && data && data.length > 0) return data as StoreRecord[];
    } catch { /* fall through */ }
  }

  return memoryStore.getStoreData(userId, limit) as Promise<StoreRecord[]>;
}

export async function getStoreDataById(id: string, userId?: string) {
  if (hasServiceRole() && userId && !isDemoUser(userId)) {
    try {
      const supabase = getServiceSupabase();
      const { data, error } = await supabase
        .from('store_data')
        .select('*')
        .eq('id', id)
        .eq('user_id', userId)
        .single();

      if (!error && data) return data as StoreRecord;
    } catch { /* fall through */ }
  }

  return memoryStore.getStoreDataById(id) as Promise<StoreRecord | null>;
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
  if (hasServiceRole() && !isDemoUser(record.user_id)) {
    try {
      const supabase = getServiceSupabase();

      // 查是否已有同日期同来源的记录
      const { data: existing } = await supabase
        .from('store_data')
        .select('id')
        .eq('user_id', record.user_id)
        .eq('import_date', record.import_date)
        .eq('import_source', record.import_source)
        .maybeSingle();

      if (existing?.id) {
        const { data: updated, error } = await supabase
          .from('store_data')
          .update({
            import_batch: record.import_batch,
            source_file: record.source_file,
            metrics: record.metrics,
            products: record.products,
          })
          .eq('id', existing.id)
          .select()
          .single();

        if (!error && updated) {
          return { row: updated as StoreRecord, isUpdate: true };
        }
      } else {
        const { data: inserted, error } = await supabase
          .from('store_data')
          .insert({
            user_id: record.user_id,
            import_date: record.import_date,
            import_batch: record.import_batch,
            import_source: record.import_source,
            source_file: record.source_file,
            metrics: record.metrics,
            products: record.products,
          })
          .select()
          .single();

        if (!error && inserted) {
          return { row: inserted as StoreRecord, isUpdate: false };
        }
      }
    } catch { /* fall through */ }
  }

  return memoryStore.upsertStoreData(record);
}

// ---- diagnostics ----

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

export async function getDiagnostics(userId: string, storeDataId?: string | null, limit = 50) {
  if (hasServiceRole() && !isDemoUser(userId)) {
    try {
      const supabase = getServiceSupabase();
      let query = supabase
        .from('diagnostics')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (storeDataId) query = query.eq('store_data_id', storeDataId);

      const { data, error } = await query;
      if (!error && data && data.length > 0) return data as DiagnosisRecord[];
    } catch { /* fall through */ }
  }

  if (storeDataId) {
    return memoryStore.getDiagnosticsByStoreDataId(userId, storeDataId) as Promise<DiagnosisRecord[]>;
  }
  return memoryStore.getDiagnostics(userId, limit) as Promise<DiagnosisRecord[]>;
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
) {
  if (records.length === 0) return [];

  const userId = records[0].user_id;

  if (hasServiceRole() && !isDemoUser(userId)) {
    try {
      const supabase = getServiceSupabase();
      const { error } = await supabase.from('diagnostics').insert(
        records.map(d => ({
          user_id: d.user_id,
          store_data_id: d.store_data_id,
          diagnosis_type: d.diagnosis_type,
          severity: d.severity,
          message: d.message,
          recommendation: d.recommendation,
        }))
      );
      if (!error) return records;
    } catch { /* fall through */ }
  }

  return memoryStore.insertDiagnostics(records);
}
