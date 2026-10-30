import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    serverActions: {
      // Form lamaran (multipart): pas foto ≤1 MB + surat lamaran PDF ≤1 MB (LIMITS di lib/career/career-api.ts)
      // + payload JSON CV (< ±200 KB) + overhead multipart ≈ 2,3 MB terburuk.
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
