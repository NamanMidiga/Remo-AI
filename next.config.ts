import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    '@whiskeysockets/baileys',
    '@hapi/boom',
    'pino',
    'qrcode-terminal',
  ],
};

export default nextConfig;
