import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  transpilePackages: ["tone"],
  webpack: (config) => {
    // Tone's package.json "browser" field points at a UMD bundle, which hides
    // the ESM named exports from webpack. Force the ESM entry instead.
    config.resolve.alias = {
      ...config.resolve.alias,
      tone: path.resolve(__dirname, "node_modules/tone/build/esm/index.js"),
    };
    return config;
  },
};

export default nextConfig;
