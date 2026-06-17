# 部署指南：PDD 电商数据分析仪表盘

## 概述

从本地开发 → 商家可访问的线上产品，需要完成 3 步：

1. 在 Supabase 创建数据库表
2. 配置 service_role key
3. 部署到 Vercel

---

## 第一步：Supabase 数据库初始化

### 1.1 获取 service_role key

1. 打开 [Supabase Dashboard](https://supabase.com/dashboard/project/bwzmjjpdrimhimozuzbp)
2. 左侧菜单 → **Project Settings** → **API**
3. 找到 `service_role` 下方的 key（以 `eyJ...` 开头）
4. 复制这个 key，填入 `.env.local` 的 `SUPABASE_SERVICE_ROLE_KEY=`

### 1.2 执行 SQL migration

1. 在 Supabase Dashboard → 左侧菜单 → **SQL Editor**
2. 点击 **New query**
3. 打开项目中的 `supabase/migrations/001_create_tables.sql`
4. 复制全部内容，粘贴到 SQL Editor
5. 点击右下角 **Run** 执行

执行成功后会创建：
- `store_data` 表 — 存储上传的店铺数据
- `diagnostics` 表 — 存储诊断结果
- RLS 策略 — 每个商家只能访问自己的数据

---

## 第二步：部署到 Vercel

### 2.1 登录 Vercel

在项目目录下运行：

```bash
cd "E:\PDD Contend\web"
npx vercel login
```

浏览器会打开 Vercel 登录页 → 用 GitHub/GitLab/邮箱登录 → 自动回到命令行。

### 2.2 部署

```bash
npx vercel
```

首次部署时 Vercel 会问几个问题：
- Set up and deploy? → **Y**
- Which scope? → 选择你的账号
- Link to existing project? → **N**
- Project name? → 回车使用默认（或自定义）
- In which directory is your code? → **./** (回车)
- Auto-detected Next.js. Want to override? → **N**

### 2.3 配置环境变量

部署完成后，在 Vercel Dashboard 设置环境变量：

1. 打开项目 → **Settings** → **Environment Variables**
2. 添加以下变量（从 `.env.local` 复制值）：

| Key | Value |
|-----|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://bwzmjjpdrimhimozuzbp.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIs...`（你的 anon key） |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJhbGciOiJIUzI1NiIs...`（你的 service_role key） |
| `DEEPSEEK_API_KEY` | （可选）DeepSeek API Key |

3. 保存后，在 **Deployments** 页面点击 **Redeploy**（最新部署右侧的 ⋮ → Redeploy）

---

## 第三步：让商家注册使用

### 3.1 配置 Supabase Auth

1. Supabase Dashboard → **Authentication** → **Providers**
2. 确认 **Email** provider 已启用
3. 可选：关闭 "Confirm email"（开发阶段方便测试）
   - **Authentication** → **Settings** → 关闭 **Confirm email**

### 3.2 商家使用流程

1. 商家打开 `https://你的项目.vercel.app`
2. 点击「免费开始使用」→ 注册账号（邮箱+密码）
3. 收到确认邮件 → 点击确认链接
4. 登录 → 上传生意参谋导出的 CSV/XLSX 文件
5. 查看仪表盘、诊断报告
6. 可导出 PDF 报告

---

## 验证清单

部署后逐项检查：

- [ ] 首页 `https://你的项目.vercel.app` 正常显示
- [ ] 点击「快速体验」→ 进入仪表盘，显示上传区域
- [ ] 上传 CSV → 数据正常解析展示
- [ ] 注册新账号 → 收到确认邮件 → 登录成功
- [ ] 登录后上传数据 → 刷新页面数据仍在（数据库持久化生效）
- [ ] 下载 PDF → 文件正常导出

---

## 常见问题

**Q: 部署后上传数据失败？**
检查 Vercel 环境变量中 `SUPABASE_SERVICE_ROLE_KEY` 是否正确。

**Q: 注册后收不到确认邮件？**
Supabase 免费版有邮件发送限制。可以关闭邮件确认（Auth → Settings → Confirm email）。

**Q: 想用自己的域名？**
Vercel 项目 → Settings → Domains → 添加自定义域名。
