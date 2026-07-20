import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  turbopack: {
    // Pin the workspace root to this app. Otherwise Turbopack resolves modules
    // (e.g. `@import 'tailwindcss'`) from the parent folder and can't find node_modules.
    root: path.join(__dirname, "."),
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pub-6742098f9e6943cca97afd5722576836.r2.dev',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
