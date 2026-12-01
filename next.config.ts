import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    serverActions: {
      // Form lamaran (multipart): total semua berkas (pas foto + surat lamaran + lampiran) ≤5 MB
      // (LIMITS.filesTotalMaxBytes di lib/career/career-api.ts) + payload JSON CV (< ±200 KB) + overhead multipart.
      bodySizeLimit: "6mb",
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
