import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Lightweight Charts používá globální `window`, transpiluje se v klientských komponentách
  // přes dynamic import s `ssr: false` (viz components/Chart.tsx).
};

export default nextConfig;
