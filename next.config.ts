import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/tienda",
        destination: "/",
        permanent: true,
      },
      {
        source: "/tienda/mis-compras",
        destination: "/mis-compras",
        permanent: true,
      },
      {
        source: "/tienda/online",
        destination: "/online",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
