import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@observer/simulation', 'three'],
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
