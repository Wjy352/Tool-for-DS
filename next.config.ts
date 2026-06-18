import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
  // CloudBase 静态托管部署，不需要图片优化
  images: { unoptimized: true },
};

export default nextConfig;
