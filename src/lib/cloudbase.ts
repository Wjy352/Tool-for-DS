// CloudBase SDK 初始化（替代 Supabase）
// 国内直连，无需科学上网

import cloudbase from '@cloudbase/js-sdk';

const ENV_ID = 'cloud1-d4gc9ylh0979a158e';

let app: ReturnType<typeof cloudbase.init> | null = null;

export function getCloudBase() {
  if (!app) {
    app = cloudbase.init({ env: ENV_ID });
  }
  return app;
}

export function getAuth() {
  return getCloudBase().auth();
}

export function getDB() {
  return getCloudBase().database();
}

export { cloudbase };
