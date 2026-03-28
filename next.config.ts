import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
