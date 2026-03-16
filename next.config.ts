import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb'  // Default is 1MB, Excel files with 26k rows need more
    }
  }
};

export default nextConfig;
