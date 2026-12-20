import type { NextConfig } from "next";

// o PDF é gerado no download e nas telas que enviam e-mail
const arquivosPdf = ["./assets/fontes/**", "./assets/pix-qr.png", "./public/marca/logo-horizontal.png"];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // fontes do PDF lidas do disco em tempo de execução (Vercel)
  outputFileTracingIncludes: {
    "/pedidos/[id]": arquivosPdf,
    "/pedidos/[id]/orcamento": arquivosPdf,
    "/clientes": arquivosPdf,
    "/clientes/[id]": arquivosPdf,
    "/clientes/lembretes": arquivosPdf,
  },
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
