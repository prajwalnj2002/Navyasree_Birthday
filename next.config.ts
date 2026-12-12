import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false, // hides the round "N" badge that `npm run dev` shows in the bottom-left corner
  images: {
    formats: ["image/webp"],
    deviceSizes: [420, 640, 828, 1080, 1440, 1920],
    qualities: [75, 85],
    // Photos come from the signed-in-only /api/media route, which resizes them on the server (see src/lib/imageLoader.ts).
    loader: "custom",
    loaderFile: "./src/lib/imageLoader.ts",
  },
};

export default nextConfig;
