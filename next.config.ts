import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false, // hides the round "N" badge that `npm run dev` shows in the bottom-left corner
  images: {
    formats: ["image/webp"],
    deviceSizes: [420, 640, 828, 1080, 1440, 1920],
    qualities: [75, 85],
  },
};

export default nextConfig;
