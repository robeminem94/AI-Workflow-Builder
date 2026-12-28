import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // next/image is not used, so the public /_next/image optimizer stays off.
  images: {
    unoptimized: true
  },
  turbopack: {
    root: projectRoot
  }
};

export default nextConfig;
