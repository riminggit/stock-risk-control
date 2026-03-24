/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // API 代理（开发环境转发到 FastAPI）
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/:path*`,
      },
    ];
  },

  // 图片域名
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.sinajs.cn' },
      { protocol: 'https', hostname: 'image.sinajs.cn' },
    ],
  },

  // 环境变量
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_WS_URL: process.env.NEXT_PUBLIC_WS_URL,
  },

  experimental: {
    optimizePackageImports: ['lucide-react', 'recharts', 'echarts-for-react'],
  },
};

module.exports = nextConfig;
