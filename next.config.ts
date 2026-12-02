import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
      allowedOrigins:
        process.env.ALLOWED_ORIGINS?.split(",")
          .map((s) => s.trim())
          .filter(Boolean) ?? [],
    },
  },
};

export default nextConfig;
