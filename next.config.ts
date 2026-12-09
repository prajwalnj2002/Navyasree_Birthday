import type { NextConfig } from "next";
import { CLOUDINARY_CLOUD_NAME } from "./src/lib/cloudinaryConfig";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false, // hides the round "N" badge that `npm run dev` shows in the bottom-left corner
  images: {
    formats: ["image/webp"],
    deviceSizes: [420, 640, 828, 1080, 1440, 1920],
    qualities: [75, 85],
    // Photos are served from Cloudinary; only this account's images may be optimised.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: `/${CLOUDINARY_CLOUD_NAME}/image/upload/**`,
      },
    ],
  },
};

export default nextConfig;
