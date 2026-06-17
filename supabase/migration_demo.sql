-- Demo 模式迁移：将 user_id 从 uuid 改为 text，允许未登录使用
-- 在 Supabase SQL Editor 中执行此文件

-- 1. 解除 user_id 的 uuid 限制
ALTER TABLE store_data
  ALTER COLUMN user_id TYPE text,
  ALTER COLUMN user_id DROP DEFAULT;

ALTER TABLE diagnostics
  ALTER COLUMN user_id TYPE text,
  ALTER COLUMN user_id DROP DEFAULT;

-- 2. 删除旧的 RLS 策略
DROP POLICY IF EXISTS "Users can view their own data" ON store_data;
DROP POLICY IF EXISTS "Users can insert their own data" ON store_data;
DROP POLICY IF EXISTS "Users can update their own data" ON store_data;
DROP POLICY IF EXISTS "Users can delete their own data" ON store_data;

DROP POLICY IF EXISTS "Users can view their own diagnostics" ON diagnostics;
DROP POLICY IF EXISTS "Users can insert their own diagnostics" ON diagnostics;
DROP POLICY IF EXISTS "Users can update their own diagnostics" ON diagnostics;
DROP POLICY IF EXISTS "Users can delete their own diagnostics" ON diagnostics;

-- 3. 创建宽松策略（MVP 阶段允许所有操作）
CREATE POLICY "Anyone can manage store_data" ON store_data FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Anyone can manage diagnostics" ON diagnostics FOR ALL USING (true) WITH CHECK (true);
