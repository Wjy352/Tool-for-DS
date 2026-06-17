# 电商数据分析 Web 应用

基于 Next.js + Supabase 的电商店铺数据分析平台。

## 功能

- 📤 上传生意参谋导出的 CSV/XLSX 文件
- 📊 可视化仪表盘（GMV、访客数、转化率、客单价）
- 🔍 智能诊断（自动识别问题并给出建议）
- 🔐 用户认证和数据隔离

## 快速开始

### 1. 创建 Supabase 项目

1. 访问 [supabase.com](https://supabase.com) 注册账号
2. 创建新项目
3. 在 Settings > API 中获取 `Project URL` 和 `anon` key

### 2. 配置环境变量

编辑 `.env.local`：

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 3. 创建数据库表

在 Supabase 控制台的 SQL Editor 中执行 `supabase/schema.sql` 中的 SQL 语句。

### 4. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## 使用流程

1. 注册/登录账号
2. 上传生意参谋导出的 CSV 或 XLSX 文件
3. 查看仪表盘数据和诊断结果

## 项目结构

```
web/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── upload/route.ts      # 文件上传 API
│   │   │   ├── dashboard/route.ts   # 仪表盘数据 API
│   │   │   └── diagnosis/route.ts   # 诊断 API
│   │   ├── auth/
│   │   │   └── login/page.tsx       # 登录页面
│   │   ├── dashboard/page.tsx       # 仪表盘页面
│   │   └── page.tsx                 # 首页（重定向）
│   └── lib/
│       └── supabase.ts              # Supabase 客户端
├── supabase/
│   └── schema.sql                   # 数据库 Schema
├── .env.local                       # 环境变量
└── package.json
```
