# CloudBase CloudRun — Next.js Docker 部署
FROM node:20-alpine AS base
WORKDIR /app

# 复制依赖配置
COPY package.json package-lock.json ./
RUN npm ci --production=false

# 复制源码
COPY . .

# 构建
RUN npm run build

# 精简运行
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=base /app/package.json /app/package-lock.json ./
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/.next ./.next
COPY --from=base /app/public ./public
COPY --from=base /app/next.config.ts ./

EXPOSE 3000
CMD ["npx", "next", "start", "-H", "0.0.0.0", "-p", "3000"]
