import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // fontes do PDF lidas do disco em tempo de execução (Vercel)
  outputFileTracingIncludes: { "/pedidos/[id]/orcamento": ["./assets/fontes/**", "./assets/pix-qr.png", "./public/marca/logo-horizontal.png"] },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
