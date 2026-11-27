import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sin esto, el modo desarrollo busca "tailwindcss" en la carpeta superior
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
