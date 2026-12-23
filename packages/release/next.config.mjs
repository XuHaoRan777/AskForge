/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    agentUpgrade: 'security',
  },
  transpilePackages: ['@lowcode/share'],
  allowedDevOrigins: ['127.0.0.1'],
};

export default nextConfig;
