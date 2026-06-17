// 内存存储 — demo 模式 / Supabase 不可用时的回退方案
// 使用 globalThis 确保跨路由模块共享同一份数据

interface StoreRecord {
  id: string;
  user_id: string;
  import_date: string;
  import_batch: string;
  import_source: string;
  source_file: string;
  metrics: Record<string, number>;
  products: Record<string, unknown>[];
  created_at: string;
}

interface DiagnosisRecord {
  id: string;
  user_id: string;
  store_data_id: string;
  diagnosis_type: string;
  severity: string;
  message: string;
  recommendation: string;
  created_at: string;
}

interface MemStore {
  storeData: StoreRecord[];
  diagnostics: DiagnosisRecord[];
  idCounter: number;
}

const g = globalThis as typeof globalThis & { __mem_store?: MemStore };

function getStore(): MemStore {
  if (!g.__mem_store) {
    g.__mem_store = { storeData: [], diagnostics: [], idCounter: 0 };
  }
  return g.__mem_store;
}

function nextId(): string {
  const s = getStore();
  s.idCounter++;
  return `local-${Date.now()}-${s.idCounter}`;
}

export const memoryStore = {
  async insertStoreData(record: Omit<StoreRecord, 'id' | 'created_at'>) {
    const s = getStore();
    const row: StoreRecord = {
      ...record,
      id: nextId(),
      created_at: new Date().toISOString(),
    };
    s.storeData.unshift(row);
    return row;
  },

  // 增量更新：同一 import_date + import_source → 覆盖；不同 source → 追加
  async upsertStoreData(record: Omit<StoreRecord, 'id' | 'created_at'>): Promise<{ row: StoreRecord; isUpdate: boolean }> {
    const s = getStore();
    // 查找同日期同来源的已有记录
    const existingIdx = s.storeData.findIndex(
      d => d.user_id === record.user_id &&
            d.import_date === record.import_date &&
            d.import_source === record.import_source
    );

    const now = new Date().toISOString();
    if (existingIdx !== -1) {
      // 覆盖更新
      const existing = s.storeData[existingIdx];
      const updated: StoreRecord = {
        ...existing,
        import_batch: record.import_batch,
        source_file: record.source_file,
        metrics: record.metrics,
        products: record.products,
        created_at: now,
      };
      s.storeData.splice(existingIdx, 1);
      s.storeData.unshift(updated);
      return { row: updated, isUpdate: true };
    }

    // 新纪录
    const row: StoreRecord = { ...record, id: nextId(), created_at: now };
    s.storeData.unshift(row);
    return { row, isUpdate: false };
  },

  async deleteStoreData(id: string): Promise<void> {
    const s = getStore();
    s.storeData = s.storeData.filter(d => d.id !== id);
  },

  async getStoreData(userId: string, limit = 30): Promise<StoreRecord[]> {
    const s = getStore();
    return s.storeData
      .filter(d => d.user_id === userId)
      .sort((a, b) => new Date(b.import_date).getTime() - new Date(a.import_date).getTime())
      .slice(0, limit);
  },

  async getStoreDataById(id: string): Promise<StoreRecord | null> {
    const s = getStore();
    return s.storeData.find(d => d.id === id) || null;
  },

  async insertDiagnostics(
    records: Omit<DiagnosisRecord, 'id' | 'created_at'>[]
  ) {
    const s = getStore();
    const rows = records.map(r => ({
      ...r,
      id: nextId(),
      created_at: new Date().toISOString(),
    }));
    s.diagnostics.unshift(...rows);
    return rows;
  },

  async getDiagnostics(userId: string, limit = 50): Promise<DiagnosisRecord[]> {
    const s = getStore();
    return s.diagnostics
      .filter(d => d.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, limit);
  },

  async getDiagnosticsByStoreDataId(userId: string, storeDataId: string) {
    const s = getStore();
    return s.diagnostics
      .filter(d => d.user_id === userId && d.store_data_id === storeDataId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },
};

// 判断是否为 demo 模式（user_id 不是合法 UUID 即为 demo）
export function isDemoUser(userId: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return !uuidRegex.test(userId);
}
