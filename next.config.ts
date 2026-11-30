import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: { serverActions: { bodySizeLimit: "4mb" } }, // importación de hasta 5000 productos
};

export default nextConfig;
