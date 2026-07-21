import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // outputFileTracingRoot: path.resolve(__dirname, '../../'),  // Uncomment and add 'import path from "path"' if needed
  /* config options here */
  allowedDevOrigins: ['*.dev.coze.site'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*',
        pathname: '/**',
      },
    ],
  },
  env: {
    CHAT_API_KEY: process.env.CHAT_API_KEY,
    CHAT_API_URL: process.env.CHAT_API_URL,
    CHAT_MODEL: process.env.CHAT_MODEL,
    IMAGE_API_KEY: process.env.IMAGE_API_KEY,
    IMAGE_API_URL: process.env.IMAGE_API_URL,
    IMAGE_MODEL: process.env.IMAGE_MODEL,
    API_TIMEOUT_CHAT: process.env.API_TIMEOUT_CHAT,
    API_TIMEOUT_IMAGE: process.env.API_TIMEOUT_IMAGE,
  },
};

export default nextConfig;
