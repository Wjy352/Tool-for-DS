-- ============================================================
-- PDD 电商数据分析仪表盘 — 数据库初始化
-- 在 Supabase SQL Editor 中执行此文件：
-- https://bwzmjjpdrimhimozuzbp.supabase.co → SQL Editor → New Query
-- ============================================================

-- 1. 店铺数据表
CREATE TABLE IF NOT EXISTS public.store_data (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     TEXT NOT NULL,
  import_date DATE NOT NULL,
  import_batch TEXT NOT NULL,
  import_source TEXT NOT NULL DEFAULT 'full',
  source_file TEXT NOT NULL,
  metrics     JSONB NOT NULL DEFAULT '{}',
  products    JSONB NOT NULL DEFAULT '[]',
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- 索引：按用户+日期+来源快速查找（增量更新用）
CREATE INDEX IF NOT EXISTS idx_store_data_merge
  ON public.store_data (user_id, import_date, import_source);

-- 索引：按用户+日期排序（仪表盘用）
CREATE INDEX IF NOT EXISTS idx_store_data_user_date
  ON public.store_data (user_id, import_date DESC);

-- RLS 策略：商家只能读写自己的数据
ALTER TABLE public.store_data ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users own data" ON public.store_data;
CREATE POLICY "Users own data" ON public.store_data
  FOR ALL
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);


-- 2. 诊断结果表
CREATE TABLE IF NOT EXISTS public.diagnostics (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         TEXT NOT NULL,
  store_data_id   UUID NOT NULL REFERENCES public.store_data(id) ON DELETE CASCADE,
  diagnosis_type  TEXT NOT NULL,
  severity        TEXT NOT NULL CHECK (severity IN ('high', 'medium', 'low')),
  message         TEXT NOT NULL,
  recommendation  TEXT NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_diagnostics_user
  ON public.diagnostics (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_diagnostics_store_data
  ON public.diagnostics (store_data_id);

ALTER TABLE public.diagnostics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users own diagnostics" ON public.diagnostics;
CREATE POLICY "Users own diagnostics" ON public.diagnostics
  FOR ALL
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);


-- 3. 自动更新 updated_at 触发器
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_store_data_updated_at ON public.store_data;
CREATE TRIGGER trg_store_data_updated_at
  BEFORE UPDATE ON public.store_data
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
