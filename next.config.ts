import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // 1. Output standalone build (reduces deployment footprint and memory usage)
  output: 'standalone',

  // 2. Disable TypeScript type-checking during builds on Render
  // (Prevents extra Node worker processes from spiking RAM)
  typescript: {
    ignoreBuildErrors: true,
  },

  // 3. Disable ESLint during builds on Render
  eslint: {
    ignoreDuringBuilds: true,
  },

  // 4. Limit CPU core usage & disable worker threads during static page generation
  // (Forces Next.js to build sequentially rather than spawning high-memory parallel threads)
  experimental: {
    workerThreads: false,
    cpus: 1,
  },

  // 5. Disable default image optimization to prevent memory spikes
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
