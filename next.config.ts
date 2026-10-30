import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    serverActions: {
      // Form lamaran: CV maks 2 MB (MAX_CV_BYTES di app/lowongan/[slug]/lamar/shared.ts)
      // + surat lamaran (maks 5.000 karakter) + field teks + overhead multipart.
      bodySizeLimit: "3mb",
    },
  },
  cacheComponents: true,
  // Jangan log argumen Server Action (berisi data pribadi pelamar) di terminal dev.
  logging: {
    serverFunctions: false,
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
