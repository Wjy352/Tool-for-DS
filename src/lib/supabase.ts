import { createClient, SupabaseClient } from '@supabase/supabase-js';

let anonInstance: SupabaseClient | null = null;
let serviceInstance: SupabaseClient | null = null;

// 客户端用：anon key（有 RLS 保护）
export function getSupabase(): SupabaseClient {
  if (anonInstance) return anonInstance;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error('Supabase credentials not configured.');
  }

  anonInstance = createClient(url, key);
  return anonInstance;
}

// 服务端用：service_role key（绕过 RLS，API route 中自行做用户隔离）
export function getServiceSupabase(): SupabaseClient {
  if (serviceInstance) return serviceInstance;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY not configured.');
  }

  serviceInstance = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return serviceInstance;
}

// 检查 service_role 是否已配置
export function hasServiceRole(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
