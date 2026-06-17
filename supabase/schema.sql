-- 店铺数据宽表（MVP阶段）
CREATE TABLE IF NOT EXISTS store_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- 导入信息
  import_date date NOT NULL,
  import_batch text NOT NULL,
  import_source text NOT NULL CHECK (import_source IN ('traffic', 'transaction', 'product', 'full')),
  source_file text,
  
  -- 核心指标（JSONB存储，灵活扩展）
  metrics jsonb NOT NULL DEFAULT '{}',
  
  -- 商品明细（JSONB数组）
  products jsonb DEFAULT '[]',
  
  -- 流量来源（JSONB）
  traffic_sources jsonb DEFAULT '{}',
  
  -- 时间戳
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 诊断记录
CREATE TABLE IF NOT EXISTS diagnostics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  store_data_id uuid REFERENCES store_data(id) ON DELETE CASCADE,
  diagnosis_type text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('high', 'medium', 'low')),
  message text NOT NULL,
  recommendation text,
  raw_data jsonb,
  created_at timestamptz DEFAULT now()
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_store_data_user_id ON store_data(user_id);
CREATE INDEX IF NOT EXISTS idx_store_data_import_date ON store_data(import_date);
CREATE INDEX IF NOT EXISTS idx_store_data_import_batch ON store_data(import_batch);
CREATE INDEX IF NOT EXISTS idx_diagnostics_user_id ON diagnostics(user_id);
CREATE INDEX IF NOT EXISTS idx_diagnostics_store_data_id ON diagnostics(store_data_id);

-- RLS 策略
ALTER TABLE store_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostics ENABLE ROW LEVEL SECURITY;

-- store_data 表策略
CREATE POLICY "Users can view their own data" ON store_data
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own data" ON store_data
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own data" ON store_data
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own data" ON store_data
  FOR DELETE USING (auth.uid() = user_id);

-- diagnostics 表策略
CREATE POLICY "Users can view their own diagnostics" ON diagnostics
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own diagnostics" ON diagnostics
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own diagnostics" ON diagnostics
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own diagnostics" ON diagnostics
  FOR DELETE USING (auth.uid() = user_id);

-- 更新时间戳触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_store_data_updated_at BEFORE UPDATE ON store_data
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
