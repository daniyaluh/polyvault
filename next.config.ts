import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow placeholder images & R2 CDN
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.r2.cloudflarestorage.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },

  // Enable React strict mode for catching bugs early
  reactStrictMode: true,

  // Transpile Three.js ecosystem for SSR compatibility
  transpilePackages: ["three", "@react-three/fiber", "@react-three/drei"],

  // Security headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
